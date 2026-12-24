import { Notice, Platform, TFile, setIcon, type App } from "obsidian";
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

interface PointerPoint {
	x: number;
	y: number;
}

const CHROME_SELECTORS = [
	".view-header",
	".mobile-navbar",
	".workspace-tab-header-container",
	".status-bar",
];

export class Lightbox {
	private readonly options: LightboxOptions;
	private overlay: HTMLElement | null = null;
	private photoEl: HTMLImageElement | null = null;
	private detailsEl: HTMLElement | null = null;
	private sideEl: HTMLElement | null = null;
	private stripEl: HTMLElement | null = null;
	private counterEl: HTMLElement | null = null;
	private playBtn: HTMLButtonElement | null = null;
	private moreMenu: HTMLElement | null = null;
	private detailsBtn: HTMLButtonElement | null = null;
	private openBtn: HTMLButtonElement | null = null;
	private stageEl: HTMLElement | null = null;
	private topEl: HTMLElement | null = null;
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
	private detailsOpen = false;
	private keyHandler: ((event: KeyboardEvent) => void) | null = null;
	private wheelHandler: ((event: WheelEvent) => void) | null = null;
	private resizeHandler: (() => void) | null = null;
	private readonly pointers = new Map<number, PointerPoint>();
	private readonly hiddenChrome: Array<{ el: HTMLElement; display: string }> = [];
	private pinchStartDist = 0;
	private pinchStartScale = 1;
	private gestureStartX = 0;
	private gestureStartY = 0;
	private gestureMoved = false;
	private lastTapAt = 0;

	constructor(options: LightboxOptions) {
		this.options = options;
		this.index = options.index;
	}

	open(): void {
		if (this.overlay) return;
		const overlay = document.body.createDiv({ cls: "pg-viewer" });
		this.overlay = overlay;
		overlay.setAttr("tabindex", "-1");
		document.body.addClass("pg-viewer-open");
		this.hideChrome();
		this.syncCompact();

		const top = overlay.createDiv({ cls: "pg-viewer-top" });
		this.topEl = top;
		this.iconButton(top, "x", t("close"), () => this.close(), "pg-viewer-btn pg-viewer-close");
		this.counterEl = top.createDiv({ cls: "pg-viewer-counter" });
		const actions = top.createDiv({ cls: "pg-viewer-actions" });
		this.toolButton(actions, "−", t("zoomOut"), () => this.nudgeZoom(1 / 1.25), "pg-viewer-btn pg-viewer-desktop");
		this.toolButton(actions, "+", t("zoomIn"), () => this.nudgeZoom(1.25), "pg-viewer-btn pg-viewer-desktop");
		this.toolButton(actions, "⤢", t("fitWindow"), () => this.resetView(), "pg-viewer-btn pg-viewer-desktop");
		this.toolButton(actions, "1:1", t("actualSize"), () => this.showActualSize(), "pg-viewer-btn pg-viewer-desktop");
		this.detailsBtn = this.iconButton(actions, "info", t("metadata"), () => this.toggleDetails(), "pg-viewer-btn pg-viewer-mobile");
		this.playBtn = this.iconButton(actions, "play", t("play"), () => this.toggleSlideshow());
		this.toolButton(actions, "⧉", t("copyEmbed"), () => {
			void this.copyEmbed();
		}, "pg-viewer-btn pg-viewer-desktop");
		this.toolButton(actions, "↗", t("openFile"), () => this.openCurrentFile(), "pg-viewer-btn pg-viewer-desktop");
		this.iconButton(actions, "ellipsis", t("more"), () => this.toggleMore(), "pg-viewer-btn pg-viewer-mobile");
		this.toolButton(actions, "×", t("close"), () => this.close(), "pg-viewer-btn pg-viewer-desktop");

		this.moreMenu = overlay.createDiv({ cls: "pg-viewer-more" });
		this.moreItem(this.moreMenu, t("zoomIn"), () => this.nudgeZoom(1.25));
		this.moreItem(this.moreMenu, t("zoomOut"), () => this.nudgeZoom(1 / 1.25));
		this.moreItem(this.moreMenu, t("fitWindow"), () => this.resetView());
		this.moreItem(this.moreMenu, t("actualSize"), () => this.showActualSize());
		this.moreItem(this.moreMenu, t("copyEmbed"), () => {
			void this.copyEmbed();
		});
		this.moreItem(this.moreMenu, t("openFile"), () => this.openCurrentFile());

		const body = overlay.createDiv({ cls: "pg-viewer-body" });
		this.iconButton(body, "chevron-left", t("prev"), () => this.move(-1), "pg-viewer-nav pg-viewer-prev");
		const stage = body.createDiv({ cls: "pg-viewer-stage" });
		this.stageEl = stage;
		this.photoEl = stage.createEl("img", { cls: "pg-viewer-image" });
		this.photoEl.draggable = false;
		this.openBtn = this.iconButton(stage, "arrow-up-right", t("viewOriginal"), () => this.openCurrentFile(), "pg-viewer-original");
		this.bindStage(stage);
		this.iconButton(body, "chevron-right", t("next"), () => this.move(1), "pg-viewer-nav pg-viewer-next");

		const side = overlay.createDiv({ cls: "pg-viewer-side" });
		this.sideEl = side;
		const sideHead = side.createDiv({ cls: "pg-viewer-side-head" });
		sideHead.createDiv({ cls: "pg-viewer-side-title", text: t("metadata") });
		this.iconButton(sideHead, "x", t("close"), () => this.setDetailsOpen(false), "pg-viewer-btn pg-viewer-mobile");
		this.detailsEl = side.createDiv({ cls: "pg-viewer-details" });

		this.stripEl = overlay.createDiv({ cls: "pg-viewer-strip" });
		this.buildStrip();

		this.keyHandler = (event: KeyboardEvent) => this.onKey(event);
		this.wheelHandler = (event: WheelEvent) => this.onWheel(event);
		this.resizeHandler = () => {
			this.syncCompact();
			this.fitPhoto();
		};
		document.addEventListener("keydown", this.keyHandler);
		window.addEventListener("resize", this.resizeHandler);
		overlay.addEventListener("wheel", this.wheelHandler, { passive: false });
		overlay.addEventListener("click", (event) => {
			if (event.target === overlay) this.close();
			if (this.moreMenu && event.target instanceof Node && !this.moreMenu.contains(event.target)) {
				const moreBtn = overlay.querySelector(".pg-viewer-mobile[aria-label='" + t("more") + "']");
				if (event.target !== moreBtn) this.setMoreOpen(false);
			}
		});

		this.syncCompact();
		this.paintPlayButton();
		this.showCurrent();
		overlay.focus();
		if (this.options.startSlideshow) this.startSlideshow();
	}

	close(): void {
		this.stopSlideshow();
		if (this.keyHandler) document.removeEventListener("keydown", this.keyHandler);
		if (this.resizeHandler) window.removeEventListener("resize", this.resizeHandler);
		document.body.removeClass("pg-viewer-open");
		this.restoreChrome();
		this.overlay?.remove();
		this.overlay = null;
		this.photoEl = null;
		this.detailsEl = null;
		this.sideEl = null;
		this.stripEl = null;
		this.counterEl = null;
		this.playBtn = null;
		this.moreMenu = null;
		this.detailsBtn = null;
		this.openBtn = null;
		this.stageEl = null;
		this.topEl = null;
		this.keyHandler = null;
		this.wheelHandler = null;
		this.resizeHandler = null;
		this.pointers.clear();
	}

	private compact(): boolean {
		return Platform.isPhone || window.innerWidth <= 800;
	}

	private syncCompact(): void {
		const compact = this.compact();
		this.overlay?.toggleClass("is-compact", compact);
		this.placeCounter(compact);
		this.paintPlayButton();
		if (!compact) {
			this.setDetailsOpen(true);
			this.setMoreOpen(false);
			this.clearPhotoFit();
		} else if (!this.detailsOpen) {
			this.setDetailsOpen(false);
		}
		this.refreshCounter();
	}

	private placeCounter(compact: boolean): void {
		if (!this.counterEl || !this.overlay || !this.topEl || !this.stripEl) return;
		if (compact) this.overlay.insertBefore(this.counterEl, this.stripEl);
		else this.topEl.insertBefore(this.counterEl, this.topEl.querySelector(".pg-viewer-actions"));
	}

	private hideChrome(): void {
		this.restoreChrome();
		for (const selector of CHROME_SELECTORS) {
			document.querySelectorAll(selector).forEach((node) => {
				if (!(node instanceof HTMLElement)) return;
				this.hiddenChrome.push({ el: node, display: node.style.display });
				node.style.setProperty("display", "none", "important");
			});
		}
	}

	private restoreChrome(): void {
		for (const item of this.hiddenChrome) {
			if (item.display) item.el.style.display = item.display;
			else item.el.style.removeProperty("display");
		}
		this.hiddenChrome.length = 0;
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
		this.photoEl.onload = () => {
			this.fitPhoto();
			this.drawDetails();
		};
		this.refreshCounter();
		this.drawDetails();
		this.markStrip();
		this.fitPhoto();
	}

	private refreshCounter(): void {
		const item = this.current();
		if (!item || !this.counterEl) return;
		const count = `${this.index + 1} / ${this.options.items.length}`;
		this.counterEl.setText(this.compact() ? count : `${count}  ·  ${item.file.name}`);
		this.counterEl.setAttr("title", item.file.name);
	}

	private fitPhoto(): void {
		const img = this.photoEl;
		const overlay = this.overlay;
		if (!img || !overlay || !this.compact()) {
			this.clearPhotoFit();
			return;
		}
		const width = img.naturalWidth;
		const height = img.naturalHeight;
		if (!width || !height) return;

		const landscape = width >= height;
		overlay.toggleClass("is-landscape", landscape);
		overlay.toggleClass("is-portrait", !landscape);

		const reserved = this.reservedHeight();
		const available = Math.max(160, window.innerHeight - reserved);
		if (landscape) {
			img.style.width = "100%";
			img.style.height = "auto";
			img.style.maxWidth = "100%";
			img.style.maxHeight = `${available}px`;
			return;
		}

		const portraitCap = Math.min(window.innerHeight * (2 / 3), available);
		img.style.width = "auto";
		img.style.height = "auto";
		img.style.maxWidth = "100%";
		img.style.maxHeight = `${portraitCap}px`;
	}

	private reservedHeight(): number {
		const top = this.topEl?.getBoundingClientRect().height ?? 60;
		const counter = this.counterEl?.getBoundingClientRect().height ?? 28;
		const strip = this.stripEl?.getBoundingClientRect().height ?? 68;
		const styles = getComputedStyle(document.documentElement);
		const safeTop = Number.parseFloat(styles.getPropertyValue("--safe-area-inset-top")) || 0;
		const safeBottom = Number.parseFloat(styles.getPropertyValue("--safe-area-inset-bottom")) || 0;
		return top + counter + strip + safeTop + safeBottom + 16;
	}

	private clearPhotoFit(): void {
		this.overlay?.removeClass("is-landscape");
		this.overlay?.removeClass("is-portrait");
		if (!this.photoEl) return;
		this.photoEl.style.width = "";
		this.photoEl.style.height = "";
		this.photoEl.style.maxWidth = "";
		this.photoEl.style.maxHeight = "";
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
		stage.addEventListener("pointerdown", (event) => this.onPointerDown(event));
		stage.addEventListener("pointermove", (event) => this.onPointerMove(event));
		stage.addEventListener("pointerup", (event) => this.onPointerUp(event));
		stage.addEventListener("pointercancel", (event) => this.onPointerUp(event));
		stage.addEventListener("dblclick", () => this.toggleZoom());
	}

	private onPointerDown(event: PointerEvent): void {
		if (event.target instanceof Element && event.target.closest(".pg-viewer-original")) return;
		if (event.pointerType === "mouse" && event.button !== 0) return;
		this.stageEl?.setPointerCapture(event.pointerId);
		this.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
		this.gestureMoved = false;
		if (this.pointers.size === 2) {
			this.pinchStartDist = this.pointerDistance();
			this.pinchStartScale = this.scale;
			this.dragging = false;
			return;
		}
		this.dragging = true;
		this.dragOriginX = event.clientX;
		this.dragOriginY = event.clientY;
		this.panOriginX = this.panX;
		this.panOriginY = this.panY;
		this.gestureStartX = event.clientX;
		this.gestureStartY = event.clientY;
		this.stageEl?.addClass("is-dragging");
	}

	private onPointerMove(event: PointerEvent): void {
		if (!this.pointers.has(event.pointerId)) return;
		this.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
		if (this.pointers.size >= 2) {
			const dist = this.pointerDistance();
			if (this.pinchStartDist > 0) {
				this.scale = Math.min(8, Math.max(0.25, this.pinchStartScale * (dist / this.pinchStartDist)));
				this.applyTransform();
			}
			this.gestureMoved = true;
			return;
		}
		if (!this.dragging) return;
		const dx = event.clientX - this.gestureStartX;
		const dy = event.clientY - this.gestureStartY;
		if (Math.hypot(dx, dy) > 8) this.gestureMoved = true;
		if (this.scale > 1.01) {
			this.panX = this.panOriginX + (event.clientX - this.dragOriginX);
			this.panY = this.panOriginY + (event.clientY - this.dragOriginY);
			this.applyTransform();
		}
	}

	private onPointerUp(event: PointerEvent): void {
		const start = this.pointers.get(event.pointerId);
		this.pointers.delete(event.pointerId);
		if (this.pointers.size < 2) this.pinchStartDist = 0;
		if (this.pointers.size > 0) return;

		this.dragging = false;
		this.stageEl?.removeClass("is-dragging");
		if (!start) return;

		const dx = event.clientX - this.gestureStartX;
		const dy = event.clientY - this.gestureStartY;
		if (this.scale <= 1.01 && Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.2) {
			this.move(dx < 0 ? 1 : -1);
			return;
		}
		if (this.compact() && this.scale <= 1.01 && dy > 90 && Math.abs(dy) > Math.abs(dx) * 1.2) {
			this.close();
			return;
		}
		if (!this.gestureMoved && event.pointerType !== "mouse") {
			const now = Date.now();
			if (now - this.lastTapAt < 280) {
				this.toggleZoom();
				this.lastTapAt = 0;
			} else {
				this.lastTapAt = now;
			}
		}
	}

	private pointerDistance(): number {
		const points = [...this.pointers.values()];
		const first = points[0];
		const second = points[1];
		if (!first || !second) return 0;
		return Math.hypot(first.x - second.x, first.y - second.y);
	}

	private toggleZoom(): void {
		if (this.scale > 1.01) this.resetView();
		else this.showActualSize();
	}

	private toggleDetails(): void {
		this.setDetailsOpen(!this.detailsOpen);
	}

	private setDetailsOpen(open: boolean): void {
		this.detailsOpen = open;
		this.overlay?.toggleClass("is-details-open", open);
		this.detailsBtn?.toggleClass("is-active", open);
		if (open) this.setMoreOpen(false);
	}

	private toggleMore(): void {
		this.setMoreOpen(!this.overlay?.hasClass("is-more-open"));
	}

	private setMoreOpen(open: boolean): void {
		this.overlay?.toggleClass("is-more-open", open);
		if (open) this.setDetailsOpen(false);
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
		this.paintPlayButton();
		this.slideshowTimer = window.setInterval(() => this.move(1), this.options.slideshowInterval * 1000);
	}

	private stopSlideshow(): void {
		this.playing = false;
		if (this.slideshowTimer !== null) {
			window.clearInterval(this.slideshowTimer);
			this.slideshowTimer = null;
		}
		this.paintPlayButton();
	}

	private paintPlayButton(): void {
		if (!this.playBtn) return;
		const label = this.playing ? t("pause") : t("play");
		this.playBtn.setAttr("aria-label", label);
		this.playBtn.setAttr("title", label);
		if (this.compact()) {
			this.playBtn.empty();
			setIcon(this.playBtn, this.playing ? "pause" : "play");
			return;
		}
		this.playBtn.setText(this.playing ? "❚❚" : "▶");
	}

	private async copyEmbed(): Promise<void> {
		const item = this.current();
		if (!item) return;
		const link = this.options.app.fileManager.generateMarkdownLink(item.file, this.options.folderPath || "/");
		const embed = link.startsWith("!") ? link : `!${link}`;
		await navigator.clipboard.writeText(embed);
		new Notice(t("copied"));
		this.setMoreOpen(false);
	}

	private openCurrentFile(): void {
		const item = this.current();
		if (!item) return;
		this.close();
		this.options.onOpenFile(item.file);
	}

	private moreItem(parent: HTMLElement, label: string, onClick: () => void): void {
		const button = parent.createEl("button", { cls: "pg-viewer-more-item", text: label, attr: { type: "button" } });
		button.addEventListener("click", (event) => {
			event.preventDefault();
			event.stopPropagation();
			onClick();
			if (label !== t("zoomIn") && label !== t("zoomOut")) this.setMoreOpen(false);
		});
	}

	private iconButton(
		parent: HTMLElement,
		icon: string,
		title: string,
		onClick: () => void,
		cls = "pg-viewer-btn",
	): HTMLButtonElement {
		const button = parent.createEl("button", {
			cls: `${cls} clickable-icon`,
			attr: { type: "button", title, "aria-label": title },
		});
		setIcon(button, icon);
		button.addEventListener("click", (event) => {
			event.preventDefault();
			event.stopPropagation();
			onClick();
		});
		return button;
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
