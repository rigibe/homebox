package config

import (
	"testing"

	"github.com/ardanlabs/conf/v3"
)

func TestLabelMakerRelativeURLEnv(t *testing.T) {
	t.Setenv("HBOXTEST_LABEL_MAKER_RELATIVE_URL", "true")
	var cfg Config
	if _, err := conf.Parse("HBOXTEST", &cfg); err != nil {
		t.Fatal(err)
	}
	if !cfg.LabelMaker.RelativeURL {
		t.Fatal("expected relative label URLs to be enabled")
	}
}
