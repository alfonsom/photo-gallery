import { ItemView, Notice, TFile, TFolder, WorkspaceLeaf, type IconName, type ViewStateResult } from "obsidian";
import { collectImages, folderGroupKey, itemMatchesQuery, sortItems } from "./collect";
import { t } from "./i18n";
import { Lightbox } from "./lightbox";
import type PhotoGalleryPlugin from "./main";
import { clampThumb, isFitMode, isGapMode, isLayoutMode, isSortKey } from "./settings";
import {
	VIEW_TYPE,
	type FitMode,
	type GalleryItem,
	type GalleryViewState,
	type GapMode,
	type LayoutMode,
	type SortKey,
} from "./types";

export class GalleryView extends ItemView {
	private readonly plugin: PhotoGalleryPlugin;
	private folderPath = "";
	private includeSubfolders = true;
	private groupByFolder = true;
	private imagesOnly = false;
	private includeNoteImages = true;
	private sort: SortKey = "name";
	private thumbnailSize = 180;
	private layout: LayoutMode = "grid";
	private fit: FitMode = "contain";
	private gap: GapMode = "normal";
	private query = "";
	private renderToken = 0;
	private visibleItems: GalleryItem[] = [];
	private lightbox: Lightbox | null = null;
	private searchTimer: number | null = null;

	constructor(leaf: WorkspaceLeaf, plugin: PhotoGalleryPlugin) {
		super(leaf);
		this.plugin = plugin;
		this.readDefaults();
	}

	getViewType(): string {
		return VIEW_TYPE;
	}

	getDisplayText(): string {
		if (!this.folderPath) return this.app.vault.getName();
		const slash = this.folderPath.lastIndexOf("/");
		return slash >= 0 ? this.folderPath.slice(slash + 1) : this.folderPath;
	}

	getIcon(): IconName {
		return "images";
	}

	getState(): Record<string, unknown> {
		return { ...this.snapshot() };
	}

	async setState(state: unknown, result: ViewStateResult): Promise<void> {
		this.applyState(state);
		await super.setState(state, result);
		this.syncHeader();
		await this.render();
	}

	async onOpen(): Promise<void> {
		this.contentEl.addClass("pg-gallery");
		await this.render();
	}

	async onClose(): Promise<void> {
		this.lightbox?.close();
		this.lightbox = null;
		if (this.searchTimer !== null) window.clearTimeout(this.searchTimer);
		this.contentEl.empty();
	}

	folder(): string {
		return this.folderPath;
	}

	async refresh(): Promise<void> {
		await this.render();
	}

	handleRename(oldPath: string, newPath: string): void {
		if (this.folderPath === oldPath) {
			this.folderPath = newPath;
			this.syncHeader();
			return;
		}
		if (this.folderPath.startsWith(`${oldPath}/`)) {
			this.folderPath = `${newPath}${this.folderPath.slice(oldPath.length)}`;
			this.syncHeader();
		}
	}

	private readDefaults(): void {
		const settings = this.plugin.settings;
		this.includeSubfolders = settings.includeSubfolders;
		this.groupByFolder = settings.groupByFolder;
		this.imagesOnly = settings.imagesOnly;
		this.includeNoteImages = settings.includeNoteImages;
		this.sort = settings.sort;
		this.thumbnailSize = settings.thumbnailSize;
		this.layout = settings.layout;
		this.fit = settings.fit;
		this.gap = settings.gap;
	}

	private snapshot(): GalleryViewState {
		return {
			folderPath: this.folderPath,
			includeSubfolders: this.includeSubfolders,
			groupByFolder: this.groupByFolder,
			imagesOnly: this.imagesOnly,
			includeNoteImages: this.includeNoteImages,
			sort: this.sort,
			thumbnailSize: this.thumbnailSize,
			layout: this.layout,
			fit: this.fit,
			gap: this.gap,
			query: this.query,
		};
	}

	private applyState(state: unknown): void {
		if (!state || typeof state !== "object") return;
		const data = state as Partial<GalleryViewState>;
		if (typeof data.folderPath === "string") this.folderPath = data.folderPath;
		if (typeof data.includeSubfolders === "boolean") this.includeSubfolders = data.includeSubfolders;
		if (typeof data.groupByFolder === "boolean") this.groupByFolder = data.groupByFolder;
		if (typeof data.imagesOnly === "boolean") this.imagesOnly = data.imagesOnly;
		if (typeof data.includeNoteImages === "boolean") this.includeNoteImages = data.includeNoteImages;
		if (isSortKey(data.sort)) this.sort = data.sort;
		if (typeof data.thumbnailSize === "number") this.thumbnailSize = clampThumb(data.thumbnailSize);
		if (isLayoutMode(data.layout)) this.layout = data.layout;
		if (isFitMode(data.fit)) this.fit = data.fit;
		if (isGapMode(data.gap)) this.gap = data.gap;
		if (typeof data.query === "string") this.query = data.query;
	}

	private syncHeader(): void {
		const title = this.containerEl.querySelector(".view-header-title");
		if (title instanceof HTMLElement) title.setText(this.getDisplayText());
	}

	private persist(): void {
		this.app.workspace.requestSaveLayout();
		void this.plugin.rememberViewPrefs(this.snapshot());
	}

	private paintChrome(root: HTMLElement): void {
		root.style.setProperty("--pg-thumb", `${this.thumbnailSize}px`);
		root.style.setProperty("--pg-fit", this.fit);
		root.dataset.layout = this.layout;
		root.dataset.gap = this.gap;
		root.toggleClass("pg-hide-captions", this.imagesOnly);
	}

	async render(): Promise<void> {
		const token = ++this.renderToken;
		const pane = this.contentEl;
		pane.empty();
		pane.addClass("pg-gallery");
		this.paintChrome(pane);
		pane.createEl("p", { text: t("loading"), cls: "pg-status" });

		const folder = this.folderPath ? this.app.vault.getAbstractFileByPath(this.folderPath) : this.app.vault.getRoot();
		if (!(folder instanceof TFolder)) {
			pane.empty();
			pane.addClass("pg-gallery");
			this.paintChrome(pane);
			pane.createEl("p", { text: t("missing"), cls: "pg-status" });
			return;
		}

		const collected = await collectImages(this.app, folder, this.includeSubfolders, this.includeNoteImages);
		if (token !== this.renderToken) return;

		const visible = sortItems(
			collected.filter((item) => itemMatchesQuery(item, this.query)),
			this.sort,
		);
		this.visibleItems = visible;

		pane.empty();
		pane.addClass("pg-gallery");
		this.paintChrome(pane);
		this.drawControls(pane, visible.length, collected.length);

		if (visible.length === 0) {
			pane.createEl("p", { text: t("empty"), cls: "pg-status" });
			return;
		}

		if (this.groupByFolder) this.drawSections(pane, visible);
		else this.drawTiles(pane, visible);
	}

	private drawControls(pane: HTMLElement, visible: number, total: number): void {
		const bar = pane.createDiv({ cls: "pg-controls" });
		const heading = bar.createDiv({ cls: "pg-heading" });
		heading.createDiv({ cls: "pg-path", text: this.folderPath || this.app.vault.getName() });
		const count = visible === total ? t("count", { n: visible }) : `${t("count", { n: visible })} / ${total}`;
		heading.createDiv({ cls: "pg-count", text: count });

		const search = bar.createEl("input", {
			cls: "pg-search",
			attr: { type: "search", placeholder: t("searchPlaceholder"), "aria-label": t("search") },
		});
		search.value = this.query;
		search.addEventListener("input", () => {
			this.query = search.value;
			if (this.searchTimer !== null) window.clearTimeout(this.searchTimer);
			this.searchTimer = window.setTimeout(() => {
				this.persist();
				void this.render();
			}, 200);
		});

		this.addSizeControl(bar);
		this.addChoice(bar, t("layout"), this.layout, [
			["grid", t("layoutGrid")],
			["masonry", t("layoutMasonry")],
		], (value) => {
			if (!isLayoutMode(value)) return;
			this.layout = value;
			this.persist();
			void this.render();
		});
		this.addChoice(bar, t("fit"), this.fit, [
			["contain", t("fitContain")],
			["cover", t("fitCover")],
		], (value) => {
			if (!isFitMode(value)) return;
			this.fit = value;
			this.paintChrome(this.contentEl);
			this.persist();
		});
		this.addChoice(bar, t("gap"), this.gap, [
			["compact", t("gapCompact")],
			["normal", t("gapNormal")],
			["spacious", t("gapSpacious")],
		], (value) => {
			if (!isGapMode(value)) return;
			this.gap = value;
			this.paintChrome(this.contentEl);
			this.persist();
		});
		this.addChoice(bar, t("sort"), this.sort, [
			["name", t("sortName")],
			["mtime", t("sortMtime")],
			["size", t("sortSize")],
			["note", t("sortNote")],
		], (value) => {
			if (!isSortKey(value)) return;
			this.sort = value;
			this.persist();
			void this.render();
		});

		this.addToggle(bar, t("subfolders"), this.includeSubfolders, (checked) => {
			this.includeSubfolders = checked;
			this.persist();
			void this.render();
		});
		this.addToggle(bar, t("groupByFolder"), this.groupByFolder, (checked) => {
			this.groupByFolder = checked;
			this.persist();
			void this.render();
		});
		this.addToggle(bar, t("imagesOnly"), this.imagesOnly, (checked) => {
			this.imagesOnly = checked;
			this.persist();
			void this.render();
		});
		this.addToggle(bar, t("noteImages"), this.includeNoteImages, (checked) => {
			this.includeNoteImages = checked;
			this.persist();
			void this.render();
		});

		const play = bar.createEl("button", { cls: "pg-play", text: t("slideshow"), attr: { type: "button" } });
		play.addEventListener("click", () => this.openViewer(0, true));
	}

	private addSizeControl(parent: HTMLElement): void {
		const wrap = parent.createEl("label", { cls: "pg-field" });
		wrap.createSpan({ text: t("thumbSize") });
		const input = wrap.createEl("input", {
			attr: { type: "range", min: "80", max: "480", step: "10", value: String(this.thumbnailSize) },
		});
		const readout = wrap.createSpan({ cls: "pg-count", text: `${this.thumbnailSize}px` });
		input.addEventListener("input", () => {
			this.thumbnailSize = clampThumb(Number(input.value));
			readout.setText(`${this.thumbnailSize}px`);
			this.paintChrome(this.contentEl);
			this.persist();
		});
	}

	private addChoice(
		parent: HTMLElement,
		label: string,
		value: string,
		options: Array<[string, string]>,
		onChange: (value: string) => void,
	): void {
		const wrap = parent.createEl("label", { cls: "pg-field" });
		wrap.createSpan({ text: label });
		const select = wrap.createEl("select");
		for (const [optionValue, optionLabel] of options) {
			const option = select.createEl("option", { text: optionLabel, value: optionValue });
			if (optionValue === value) option.selected = true;
		}
		select.addEventListener("change", () => onChange(select.value));
	}

	private addToggle(parent: HTMLElement, label: string, checked: boolean, onChange: (checked: boolean) => void): void {
		const wrap = parent.createEl("label", { cls: "pg-toggle" });
		const input = wrap.createEl("input", { attr: { type: "checkbox" } });
		input.checked = checked;
		wrap.appendText(` ${label}`);
		input.addEventListener("change", () => onChange(input.checked));
	}

	private drawSections(pane: HTMLElement, items: GalleryItem[]): void {
		const buckets = new Map<string, GalleryItem[]>();
		for (const item of items) {
			const key = folderGroupKey(item.file, this.folderPath);
			const list = buckets.get(key) ?? [];
			list.push(item);
			buckets.set(key, list);
		}

		const keys = [...buckets.keys()].sort((left, right) => {
			if (left === this.folderPath) return -1;
			if (right === this.folderPath) return 1;
			if (left === "__elsewhere__") return 1;
			if (right === "__elsewhere__") return -1;
			return left.localeCompare(right, undefined, { sensitivity: "base" });
		});

		for (const key of keys) {
			const section = pane.createDiv({ cls: "pg-section" });
			section.createEl("h3", { cls: "pg-section-title", text: this.sectionTitle(key) });
			this.drawTiles(section, buckets.get(key) ?? []);
		}
	}

	private sectionTitle(key: string): string {
		if (key === "__elsewhere__") return t("outsideFolder");
		if (key === this.folderPath || key === "") return t("thisFolder");
		if (this.folderPath && key.startsWith(`${this.folderPath}/`)) return key.slice(this.folderPath.length + 1);
		return key || t("thisFolder");
	}

	private drawTiles(parent: HTMLElement, items: GalleryItem[]): void {
		const board = parent.createDiv({ cls: "pg-board" });
		for (const item of items) this.drawTile(board, item);
	}

	private drawTile(board: HTMLElement, item: GalleryItem): void {
		const tile = board.createDiv({ cls: "pg-tile" });
		const img = tile.createEl("img", {
			attr: {
				src: this.app.vault.getResourcePath(item.file),
				alt: item.file.name,
				loading: "lazy",
				title: item.file.path,
			},
		});
		img.addEventListener("click", () => {
			const index = this.visibleItems.findIndex((visible) => visible.file.path === item.file.path);
			this.openViewer(index < 0 ? 0 : index, false);
		});
		img.addEventListener("error", () => tile.addClass("pg-tile-missing"));

		if (this.imagesOnly) return;
		const caption = tile.createDiv({ cls: "pg-caption" });
		caption.createDiv({ cls: "pg-filename", text: item.file.name });
		if (item.sources.length === 0) {
			caption.createDiv({ cls: "pg-note", text: t("loose") });
			return;
		}
		const notes = caption.createDiv({ cls: "pg-notes" });
		for (const source of item.sources) {
			const link = notes.createEl("a", { text: source.note.path, href: "#" });
			link.addEventListener("click", (event) => {
				event.preventDefault();
				void this.app.workspace.getLeaf("tab").openFile(source.note);
			});
		}
	}

	private openViewer(index: number, startSlideshow: boolean): void {
		if (this.visibleItems.length === 0) {
			new Notice(t("empty"));
			return;
		}
		this.lightbox?.close();
		this.lightbox = new Lightbox({
			app: this.app,
			items: this.visibleItems,
			index,
			folderPath: this.folderPath,
			slideshowInterval: this.plugin.settings.slideshowInterval,
			slideshowLoop: this.plugin.settings.slideshowLoop,
			startSlideshow,
			onOpenNote: (note: TFile) => {
				void this.app.workspace.getLeaf("tab").openFile(note);
			},
			onOpenFile: (file: TFile) => {
				void this.app.workspace.getLeaf("tab").openFile(file);
			},
		});
		this.lightbox.open();
	}
}
