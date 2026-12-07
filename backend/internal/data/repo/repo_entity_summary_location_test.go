package repo

import (
	"context"
	"testing"

	"github.com/google/uuid"
	"github.com/stretchr/testify/require"
)

func TestEntitySummaryQueries_ResolveLocations(t *testing.T) {
	ctx := context.Background()
	f := newLocationFixture(t, "summary-query-locations")
	create := func(name string, parentID, locationID uuid.UUID) EntityOut {
		t.Helper()
		item, err := tRepos.Entities.Create(ctx, f.gid, EntityCreate{
			Name: name, EntityTypeID: f.itemType, ParentID: parentID, LocationID: locationID,
		})
		require.NoError(t, err)
		return item
	}
	parent := create("parent", f.attic.ID, uuid.Nil)
	child := create("child", parent.ID, uuid.Nil)
	grandchild := create("grandchild", child.ID, uuid.Nil)
	overridden := create("overridden", parent.ID, f.basement.ID)
	root := create("root", uuid.Nil, uuid.Nil)
	unlocated := create("unlocated", root.ID, uuid.Nil)

	expected := map[uuid.UUID]uuid.UUID{
		parent.ID: f.attic.ID, child.ID: f.attic.ID, grandchild.ID: f.attic.ID,
		overridden.ID: f.basement.ID, root.ID: uuid.Nil, unlocated.ID: uuid.Nil,
	}
	check := func(t *testing.T, items []EntitySummary) {
		t.Helper()
		seen := make(map[uuid.UUID]bool)
		for _, item := range items {
			want, ok := expected[item.ID]
			if !ok {
				continue
			}
			seen[item.ID] = true
			if want == uuid.Nil {
				require.Nil(t, item.Location, item.Name)
			} else {
				require.NotNil(t, item.Location, item.Name)
				require.Equal(t, want, item.Location.ID, item.Name)
			}
		}
		require.Len(t, seen, len(expected))
	}
	t.Run("group", func(t *testing.T) {
		result, err := tRepos.Entities.QueryByGroup(ctx, f.gid, EntityQuery{Page: -1, PageSize: -1})
		require.NoError(t, err)
		check(t, result.Items)
	})
	t.Run("zero asset ID", func(t *testing.T) {
		items, err := tRepos.Entities.GetAllZeroAssetID(ctx, f.gid)
		require.NoError(t, err)
		check(t, items)
	})
	t.Run("asset ID", func(t *testing.T) {
		result, err := tRepos.Entities.QueryByAssetID(ctx, f.gid, 0, -1, -1)
		require.NoError(t, err)
		check(t, result.Items)
	})
}
