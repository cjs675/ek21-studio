.PHONY: check test clippy fmt run build dmg

MANIFEST := src-tauri/Cargo.toml

check: fmt test clippy

fmt:
	cargo fmt --manifest-path $(MANIFEST) --check

test:
	cargo test --manifest-path $(MANIFEST) --lib

clippy:
	cargo clippy --manifest-path $(MANIFEST) --all-targets -- -D warnings

run:
	cargo run --manifest-path $(MANIFEST)

build:
	cargo build --manifest-path $(MANIFEST) --release

dmg: build
	./scripts/package-dmg.sh
