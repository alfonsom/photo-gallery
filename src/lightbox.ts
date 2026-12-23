import { Notice, TFile, type App } from "obsidian";
import { t } from "./i18n";
import type { GalleryItem } from "./types";

export interface LightboxOptions {
	app: App;
	items: GalleryItem[];
	index: number;
	folderPath: string;
	slideshowInterval: number;
	slideshowLoop: boolean;
	startSlideshow: boolean;
	onOpenNote: (note: TFile) => void;
	onOpenFile: (file: TFile) => void;
}

export class Lightbox {
	private readonly options: LightboxOptions;
	private overlay: HTMLElement | null = null;
	private photoEl: HTMLImageElement | null = null;
	private detailsEl: HTMLElement | null = null;
	private stripEl: HTMLElement | null = null;
	private counterEl: HTMLElement | null = null;
	private playBtn: HTMLButtonElement | null = null;
	private index: number;
	private scale = 1;
	private panX = 0;
	private panY = 0;
	private dragging = false;
	private dragOriginX = 0;
	private dragOriginY = 0;
	private panOriginX = 0;
	private panOriginY = 0;
	private slideshowTimer: number | null = null;
	private playing = false;
	private keyHandler: ((event: KeyboardEvent) => void) | null = null;
	private wheelHandler: ((event: WheelEvent) => void) | null = null;
	private moveHandler: ((event: MouseEvent) => void) | null = null;
	private upHandler: (() => void) | null = null;

	constructor(options: LightboxOptions) {
		this.options = options;
		this.index = options.index;
	}

	open(): void {
		if (this.overlay) return;
		const overlay = document.body.createDiv({ cls: "pg-viewer" });
		this.overlay = overlay;
		overlay.setAttr("tabindex", "-1");

		const top = overlay.createDiv({ cls: "pg-viewer-top" });
		this.counterEl = top.createDiv({ cls: "pg-viewer-counter" });
		const actions = top.createDiv({ cls: "pg-viewer-actions" });
		this.toolButton(actions, "−", t("zoomOut"), () => this.nudgeZoom(1 / 1.25));
		this.toolButton(actions, "+", t("zoomIn"), () => this.nudgeZoom(1.25));
		this.toolButton(actions, "⤢", t("fitWindow"), () => this.resetView());
		this.toolButton(actions, "1:1", t("actualSize"), () => this.showActualSize());
		this.playBtn = this.toolButton(actions, "▶", t("play"), () => this.toggleSlideshow());
		this.toolButton(actions, "⧉", t("copyEmbed"), () => {
			void this.copyEmbed();
		});
		this.toolButton(actions, "↗", t("openFile"), () => this.openCurrentFile());
		this.toolButton(actions, "×", t("close"), () => this.close());

		const body = overlay.createDiv({ cls: "pg-viewer-body" });
		this.toolButton(body, "‹", t("prev"), () => this.move(-1), "pg-viewer-nav pg-viewer-prev");
		const stage = body.createDiv({ cls: "pg-viewer-stage" });
		this.photoEl = stage.createEl("img", { cls: "pg-viewer-image" });
		this.photoEl.draggable = false;
		this.bindStage(stage);
		this.toolButton(body, "›", t("next"), () => this.move(1), "pg-viewer-nav pg-viewer-next");

		const side = overlay.createDiv({ cls: "pg-viewer-side" });
		side.createDiv({ cls: "pg-viewer-side-title", text: t("metadata") });
		this.detailsEl = side.createDiv({ cls: "pg-viewer-details" });

		this.stripEl = overlay.createDiv({ cls: "pg-viewer-strip" });
		this.buildStrip();

		this.keyHandler = (event: KeyboardEvent) => this.onKey(event);
		this.wheelHandler = (event: WheelEvent) => this.onWheel(event);
		document.addEventListener("keydown", this.keyHandler);
		overlay.addEventListener("wheel", this.wheelHandler, { passive: false });
		overlay.addEventListener("click", (event) => {
			if (event.target === overlay) this.close();
		});

		this.showCurrent();
		overlay.focus();
		if (this.options.startSlideshow) this.startSlideshow();
	}

	close(): void {
		this.stopSlideshow();
		if (this.keyHandler) document.removeEventListener("keydown", this.keyHandler);
		if (this.moveHandler) window.removeEventListener("mousemove", this.moveHandler);
		if (this.upHandler) window.removeEventListener("mouseup", this.upHandler);
		this.overlay?.remove();
		this.overlay = null;
		this.photoEl = null;
		this.detailsEl = null;
		this.stripEl = null;
		this.counterEl = null;
		this.playBtn = null;
		this.keyHandler = null;
		this.wheelHandler = null;
		this.moveHandler = null;
		this.upHandler = null;
	}

	private current(): GalleryItem | null {
		return this.options.items[this.index] ?? null;
	}

	private showCurrent(): void {
		const item = this.current();
		if (!item || !this.photoEl) return;
		this.resetView();
		this.photoEl.src = this.options.app.vault.getResourcePath(item.file);
		this.photoEl.alt = item.file.name;
		this.photoEl.onload = () => this.drawDetails();
		if (this.counterEl) {
			this.counterEl.setText(`${this.index + 1} / ${this.options.items.length}  ·  ${item.file.name}`);
		}
		this.drawDetails();
		this.markStrip();
	}

	private drawDetails(): void {
		const item = this.current();
		if (!item || !this.detailsEl) return;
		this.detailsEl.empty();
		this.detailRow(t("path"), item.file.path);
		this.detailRow(t("fileSize"), formatBytes(item.file.stat.size));
		const width = this.photoEl?.naturalWidth ?? 0;
		const height = this.photoEl?.naturalHeight ?? 0;
		this.detailRow(t("dimensions"), width && height ? `${width} × ${height}` : t("unknown"));
		this.detailRow(t("modified"), formatDate(item.file.stat.mtime));
		this.detailRow(t("created"), formatDate(item.file.stat.ctime));

		const notes = this.detailsEl.createDiv({ cls: "pg-viewer-notes" });
		notes.createDiv({ cls: "pg-viewer-label", text: t("sources") });
		if (item.sources.length === 0) {
			notes.createDiv({ cls: "pg-viewer-muted", text: t("loose") });
			return;
		}
		for (const source of item.sources) {
			const link = notes.createEl("a", { text: source.note.path, href: "#" });
			link.addEventListener("click", (event) => {
				event.preventDefault();
				this.close();
				this.options.onOpenNote(source.note);
			});
		}
	}

	private detailRow(label: string, value: string): void {
		if (!this.detailsEl) return;
		const row = this.detailsEl.createDiv({ cls: "pg-viewer-row" });
		row.createDiv({ cls: "pg-viewer-label", text: label });
		row.createDiv({ cls: "pg-viewer-value", text: value });
	}

	private buildStrip(): void {
		if (!this.stripEl) return;
		this.stripEl.empty();
		this.options.items.forEach((item, index) => {
			const thumb = this.stripEl!.createEl("img", {
				cls: "pg-viewer-thumb",
				attr: {
					src: this.options.app.vault.getResourcePath(item.file),
					alt: item.file.name,
					title: item.file.name,
					loading: "lazy",
				},
			});
			thumb.addEventListener("click", () => {
				this.index = index;
				this.showCurrent();
			});
		});
	}

	private markStrip(): void {
		if (!this.stripEl) return;
		const thumbs = Array.from(this.stripEl.querySelectorAll(".pg-viewer-thumb"));
		thumbs.forEach((thumb, index) => {
			thumb.toggleClass("is-active", index === this.index);
			if (index === this.index && thumb instanceof HTMLElement) {
				thumb.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
			}
		});
	}

	private move(delta: number): void {
		const total = this.options.items.length;
		if (total === 0) return;
		const next = this.index + delta;
		if (next < 0 || next >= total) {
			if (!this.options.slideshowLoop && this.playing) {
				this.stopSlideshow();
				return;
			}
			this.index = (next + total) % total;
		} else {
			this.index = next;
		}
		this.showCurrent();
	}

	private nudgeZoom(factor: number): void {
		this.scale = Math.min(8, Math.max(0.25, this.scale * factor));
		this.applyTransform();
	}

	private resetView(): void {
		this.scale = 1;
		this.panX = 0;
		this.panY = 0;
		this.applyTransform();
	}

	private showActualSize(): void {
		const img = this.photoEl;
		if (!img || !img.naturalWidth || !img.clientWidth) this.scale = 1;
		else this.scale = img.naturalWidth / img.clientWidth;
		this.panX = 0;
		this.panY = 0;
		this.applyTransform();
	}

	private applyTransform(): void {
		if (!this.photoEl) return;
		this.photoEl.style.transform = `translate(${this.panX}px, ${this.panY}px) scale(${this.scale})`;
		this.photoEl.toggleClass("is-zoomed", this.scale > 1.01);
	}

	private bindStage(stage: HTMLElement): void {
		stage.addEventListener("mousedown", (event) => {
			if (event.button !== 0) return;
			this.dragging = true;
			this.dragOriginX = event.clientX;
			this.dragOriginY = event.clientY;
			this.panOriginX = this.panX;
			this.panOriginY = this.panY;
			stage.addClass("is-dragging");
		});
		this.moveHandler = (event: MouseEvent) => {
			if (!this.dragging) return;
			this.panX = this.panOriginX + (event.clientX - this.dragOriginX);
			this.panY = this.panOriginY + (event.clientY - this.dragOriginY);
			this.applyTransform();
		};
		this.upHandler = () => {
			this.dragging = false;
			stage.removeClass("is-dragging");
		};
		window.addEventListener("mousemove", this.moveHandler);
		window.addEventListener("mouseup", this.upHandler);
		stage.addEventListener("dblclick", () => {
			if (this.scale > 1.01) this.resetView();
			else this.showActualSize();
		});
	}

	private onWheel(event: WheelEvent): void {
		event.preventDefault();
		if (event.ctrlKey || event.metaKey || this.scale > 1.01) {
			this.nudgeZoom(event.deltaY < 0 ? 1.1 : 1 / 1.1);
			return;
		}
		this.move(event.deltaY > 0 ? 1 : -1);
	}

	private onKey(event: KeyboardEvent): void {
		if (!this.overlay) return;
		const actions: Record<string, () => void> = {
			Escape: () => this.close(),
			ArrowRight: () => this.move(1),
			ArrowLeft: () => this.move(-1),
			"+": () => this.nudgeZoom(1.25),
			"=": () => this.nudgeZoom(1.25),
			"-": () => this.nudgeZoom(1 / 1.25),
			_: () => this.nudgeZoom(1 / 1.25),
			"0": () => this.resetView(),
			"1": () => this.showActualSize(),
			" ": () => this.toggleSlideshow(),
		};
		const action = actions[event.key];
		if (!action) return;
		event.preventDefault();
		action();
	}

	private toggleSlideshow(): void {
		if (this.playing) this.stopSlideshow();
		else this.startSlideshow();
	}

	private startSlideshow(): void {
		this.stopSlideshow();
		this.playing = true;
		this.playBtn?.setText("❚❚");
		this.playBtn?.setAttr("aria-label", t("pause"));
		this.playBtn?.setAttr("title", t("pause"));
		this.slideshowTimer = window.setInterval(() => this.move(1), this.options.slideshowInterval * 1000);
	}

	private stopSlideshow(): void {
		this.playing = false;
		if (this.slideshowTimer !== null) {
			window.clearInterval(this.slideshowTimer);
			this.slideshowTimer = null;
		}
		this.playBtn?.setText("▶");
		this.playBtn?.setAttr("aria-label", t("play"));
		this.playBtn?.setAttr("title", t("play"));
	}

	private async copyEmbed(): Promise<void> {
		const item = this.current();
		if (!item) return;
		const link = this.options.app.fileManager.generateMarkdownLink(item.file, this.options.folderPath || "/");
		const embed = link.startsWith("!") ? link : `!${link}`;
		await navigator.clipboard.writeText(embed);
		new Notice(t("copied"));
	}

	private openCurrentFile(): void {
		const item = this.current();
		if (!item) return;
		this.close();
		this.options.onOpenFile(item.file);
	}

	private toolButton(
		parent: HTMLElement,
		label: string,
		title: string,
		onClick: () => void,
		cls = "pg-viewer-btn",
	): HTMLButtonElement {
		const button = parent.createEl("button", { cls, text: label, attr: { type: "button", title, "aria-label": title } });
		button.addEventListener("click", (event) => {
			event.preventDefault();
			event.stopPropagation();
			onClick();
		});
		return button;
	}
}

function formatBytes(bytes: number): string {
	if (bytes < 1024) return `${bytes} B`;
	if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
	return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(timestamp: number): string {
	try {
		return new Date(timestamp).toLocaleString();
	} catch {
		return t("unknown");
	}
}
