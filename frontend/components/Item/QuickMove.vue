<script setup lang="ts">
  import { BrowserMultiFormatReader, ChecksumException, FormatException, NotFoundException } from "@zxing/library";
  import { DialogRoot } from "reka-ui";
  import { useI18n } from "vue-i18n";
  import { ArrowRightLeft } from "lucide-vue-next";
  import { toast } from "@/components/ui/sonner";
  import { Button } from "@/components/ui/button";
  import { DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
  import LocationSelector from "~/components/Location/Selector.vue";
  import type { EntityOut, EntitySummary } from "~~/lib/api/types/data-contracts";
  import { locationIdFromQR } from "~~/lib/location-qr";

  const props = defineProps<{ item: EntityOut; hasChildren: boolean }>();
  const emit = defineEmits<{ moved: [item: EntityOut] }>();
  const { t } = useI18n();
  const api = useUserApi();
  const locations = useLocationStore();
  const open = ref(false);
  const selected = ref<EntitySummary | null>(null);
  const saving = ref(false);
  const scanning = ref(false);
  const error = ref("");
  const syncWarning = ref(false);
  const checkingParentSync = ref(false);
  const video = ref<HTMLVideoElement>();
  let stream: MediaStream | undefined;
  let reader: BrowserMultiFormatReader | undefined;
  let generation = 0;

  function stopScan() {
    generation++;
    scanning.value = false;
    reader?.reset();
    reader = undefined;
    stream?.getTracks().forEach(track => track.stop());
    stream = undefined;
  }

  async function startScan() {
    stopScan();
    const token = generation;
    scanning.value = true;
    error.value = "";
    try {
      const acquired = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      if (token !== generation || !open.value) {
        acquired.getTracks().forEach(track => track.stop());
        return;
      }
      stream = acquired;
      await nextTick();
      if (token !== generation || !open.value || !video.value) {
        stopScan();
        return;
      }
      const currentReader = new BrowserMultiFormatReader();
      reader = currentReader;
      await currentReader.decodeFromStream(acquired, video.value!, async (result, scanError) => {
        if (token !== generation) return;
        if (result) {
          const id = locationIdFromQR(result.getText(), window.location.origin);
          stopScan();
          const lookupToken = generation;
          if (!id) {
            error.value = t("quick_move.invalid_qr");
            return;
          }
          const response = await api.items.getLocation(id);
          if (!open.value || lookupToken !== generation) return;
          if (response.error || !response.data?.entityType?.isLocation) {
            error.value = t("quick_move.invalid_qr");
            return;
          }
          selected.value = response.data;
        } else if (
          scanError &&
          !(scanError instanceof NotFoundException) &&
          !(scanError instanceof ChecksumException) &&
          !(scanError instanceof FormatException)
        ) {
          stopScan();
          error.value = t("quick_move.camera_error");
        }
      });
    } catch {
      if (token === generation) {
        stopScan();
        error.value = t("quick_move.camera_error");
      }
    }
  }

  async function onOpenChange(value: boolean) {
    open.value = value;
    if (!value) {
      stopScan();
      return;
    }
    selected.value = null;
    error.value = "";
    syncWarning.value = false;
    checkingParentSync.value = false;
    void locations.refreshTree();
    if (props.item.parent && !props.item.parent.entityType?.isLocation) {
      checkingParentSync.value = true;
      try {
        const parent = await api.items.get(props.item.parent.id);
        if (open.value) syncWarning.value = !!parent.error || !!parent.data?.syncChildEntityLocations;
      } catch {
        if (open.value) syncWarning.value = true;
      } finally {
        if (open.value) checkingParentSync.value = false;
      }
    }
  }

  async function move() {
    if (!selected.value || selected.value.id === props.item.location?.id || saving.value) return;
    saving.value = true;
    error.value = "";
    try {
      const response = await api.items.patch(props.item.id, {
        id: props.item.id,
        locationId: selected.value.id,
      });
      if (response.error || !response.data) {
        error.value = t("quick_move.move_error");
        return;
      }
      emit("moved", response.data);
      toast.success(t("quick_move.success"));
      await onOpenChange(false);
    } catch {
      error.value = t("quick_move.move_error");
    } finally {
      saving.value = false;
    }
  }
  onUnmounted(stopScan);
</script>

<template>
  <Button class="size-9 p-0 md:w-auto md:px-4 md:py-2" :aria-label="t('quick_move.action')" @click="onOpenChange(true)">
    <ArrowRightLeft class="size-4 md:hidden" aria-hidden="true" />
    <span class="hidden md:inline">{{ t("quick_move.action") }}</span>
  </Button>
  <DialogRoot :open="open" @update:open="onOpenChange">
    <DialogContent class="max-h-[90vh] overflow-y-auto" :aria-describedby="undefined">
      <DialogHeader
        ><DialogTitle>{{ t("quick_move.title") }}</DialogTitle></DialogHeader
      >
      <p>
        {{ t("quick_move.current") }}:
        {{ item.location?.name || t("quick_move.none") }}
      </p>
      <p v-if="hasChildren" role="note">
        {{ t("quick_move.children_warning") }}
      </p>
      <p v-if="syncWarning" role="note">{{ t("quick_move.sync_warning") }}</p>
      <LocationSelector v-model="selected" />
      <p v-if="selected">{{ t("quick_move.destination") }}: {{ selected.name }}</p>
      <p v-if="error" role="alert" class="text-destructive">{{ error }}</p>
      <video v-if="scanning" ref="video" class="w-full" style="aspect-ratio: 16 / 9" playsinline muted />
      <Button v-if="!scanning" variant="outline" @click="startScan">{{ t("quick_move.scan") }}</Button>
      <Button v-else variant="outline" @click="stopScan">{{ t("quick_move.stop") }}</Button>
      <DialogFooter>
        <Button variant="outline" :disabled="saving" @click="onOpenChange(false)">{{ t("global.cancel") }}</Button>
        <Button
          :disabled="saving || checkingParentSync || !selected || selected.id === item.location?.id"
          @click="move"
          >{{ t("quick_move.confirm") }}</Button
        >
      </DialogFooter>
    </DialogContent>
  </DialogRoot>
</template>
