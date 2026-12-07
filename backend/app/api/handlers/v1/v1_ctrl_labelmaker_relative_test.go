package v1

import "testing"

func TestRelativeLabelURL(t *testing.T) {
	for _, tc := range []struct{ input, want string }{
		{"https://example.com/item/123", "/item/123"},
		{"https://example.com/homebox/l/123", "/homebox/l/123"},
		{"https://example.com/a/001-234", "/a/001-234"},
		{"https://example.com/item/123?foo=bar", "/item/123?foo=bar"},
	} {
		if got := relativeLabelURL(tc.input); got != tc.want {
			t.Errorf("relativeLabelURL(%q) = %q, want %q", tc.input, got, tc.want)
		}
	}
}
