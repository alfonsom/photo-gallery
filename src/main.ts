import { Notice, Plugin, TFile, TFolder } from "obsidian";
import { GalleryView } from "./gallery-view";
import { setLanguageSetting, t } from "./i18n";
import { DEFAULT_SETTINGS, normalizeSettings } from "./settings";
import { PhotoGallerySettingTab } from "./settings-tab";
import { VIEW_TYPE, type GalleryViewState, type PhotoGallerySettings } from "./types";

export default class PhotoGalleryPlugin extends Plugin {
	settings: PhotoGallerySettings = { ...DEFAULT_SETTINGS };
	private refreshTimer: number | null = null;

	async onload(): Promise<void> {
		await this.loadSettings();
		this.registerView(VIEW_TYPE, (leaf) => new GalleryView(leaf, this));

		this.addCommand({
			id: "show-folder-photos",
			name: t("command"),
			callback: () => {
				const folder = this.folderFromContext();
				if (!folder) {
					new Notice(t("noFolder"));
					return;
				}
				void this.openGallery(folder);
			},
		});

		this.registerEvent(
			this.app.workspace.on("file-menu", (menu, file) => {
				if (!(file instanceof TFolder)) return;
				menu.addItem((item) => {
					item.setTitle(t("menu")).setIcon("images").onClick(() => {
						void this.openGallery(file);
					});
				});
			}),
		);

		this.app.workspace.onLayoutReady(() => {
			this.registerEvent(this.app.vault.on("create", () => this.scheduleRefresh()));
			this.registerEvent(this.app.vault.on("delete", () => this.scheduleRefresh()));
			this.registerEvent(this.app.vault.on("modify", () => this.scheduleRefresh()));
			this.registerEvent(
				this.app.vault.on("rename", (file, oldPath) => {
					for (const view of this.openGalleries()) view.handleRename(oldPath, file.path);
					this.scheduleRefresh();
				}),
			);
		});

		this.addSettingTab(new PhotoGallerySettingTab(this.app, this));
	}

	onunload(): void {
		if (this.refreshTimer !== null) window.clearTimeout(this.refreshTimer);
	}

	async loadSettings(): Promise<void> {
		this.settings = normalizeSettings(await this.loadData());
		setLanguageSetting(this.settings.language);
	}

	async saveSettings(): Promise<void> {
		setLanguageSetting(this.settings.language);
		await this.saveData(this.settings);
	}

	async rememberViewPrefs(state: GalleryViewState): Promise<void> {
		this.settings.thumbnailSize = state.thumbnailSize;
		this.settings.layout = state.layout;
		this.settings.fit = state.fit;
		this.settings.gap = state.gap;
		this.settings.includeSubfolders = state.includeSubfolders;
		this.settings.groupByFolder = state.groupByFolder;
		this.settings.imagesOnly = state.imagesOnly;
		this.settings.includeNoteImages = state.includeNoteImages;
		this.settings.sort = state.sort;
		await this.saveSettings();
	}

	folderFromContext(): TFolder | null {
		const explorerPath = this.selectedExplorerPath();
		if (explorerPath) {
			const selected = this.app.vault.getAbstractFileByPath(explorerPath);
			if (selected instanceof TFolder) return selected;
			if (selected instanceof TFile) return selected.parent;
		}
		return this.app.workspace.getActiveFile()?.parent ?? null;
	}

	async openGallery(folder: TFolder): Promise<void> {
		const alreadyOpen = this.openGalleries().find((view) => view.folder() === folder.path);
		if (alreadyOpen) {
			this.app.workspace.setActiveLeaf(alreadyOpen.leaf, { focus: true });
			await alreadyOpen.refresh();
			return;
		}

		const leaf = this.app.workspace.getLeaf("tab");
		await leaf.setViewState({
			type: VIEW_TYPE,
			active: true,
			state: {
				folderPath: folder.path,
				includeSubfolders: this.settings.includeSubfolders,
				groupByFolder: this.settings.groupByFolder,
				imagesOnly: this.settings.imagesOnly,
				includeNoteImages: this.settings.includeNoteImages,
				sort: this.settings.sort,
				thumbnailSize: this.settings.thumbnailSize,
				layout: this.settings.layout,
				fit: this.settings.fit,
				gap: this.settings.gap,
				query: "",
			},
		});
	}

	private selectedExplorerPath(): string | null {
		const focused = activeDocument.activeElement?.closest("[data-path]");
		const highlighted = activeDocument.querySelector(".nav-folder.is-active > .nav-folder-title, .nav-file.is-active > .nav-file-title");
		const node = focused ?? highlighted;
		return node?.getAttribute("data-path") ?? null;
	}

	private openGalleries(): GalleryView[] {
		return this.app.workspace
			.getLeavesOfType(VIEW_TYPE)
			.map((leaf) => leaf.view)
			.filter((view): view is GalleryView => view instanceof GalleryView);
	}

	private scheduleRefresh(): void {
		if (!this.settings.liveUpdate) return;
		if (this.refreshTimer !== null) window.clearTimeout(this.refreshTimer);
		this.refreshTimer = window.setTimeout(() => {
			this.refreshTimer = null;
			for (const view of this.openGalleries()) void view.refresh();
		}, 300);
	}
}
