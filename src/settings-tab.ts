import { App, PluginSettingTab, Setting, requireApiVersion, type SettingDefinitionItem } from "obsidian";
import { t } from "./i18n";
import type PhotoGalleryPlugin from "./main";
import { clampThumb } from "./settings";
import type { FitMode, GapMode, LanguageSetting, LayoutMode, PhotoGallerySettings, SortKey } from "./types";
import { MAX_THUMB, MIN_THUMB } from "./types";

export class PhotoGallerySettingTab extends PluginSettingTab {
	plugin: PhotoGalleryPlugin;

	constructor(app: App, plugin: PhotoGalleryPlugin) {
		super(app, plugin);
		this.plugin = plugin;
	}

	getSettingDefinitions(): SettingDefinitionItem[] {
		return [
			{
				name: t("settingThumb"),
				desc: t("settingThumbDesc"),
				control: { type: "slider", key: "thumbnailSize", min: MIN_THUMB, max: MAX_THUMB, step: 10 },
			},
			{
				name: t("settingLayout"),
				desc: t("settingLayoutDesc"),
				control: {
					type: "dropdown",
					key: "layout",
					options: { grid: t("layoutGrid"), masonry: t("layoutMasonry") },
				},
			},
			{
				name: t("settingFit"),
				desc: t("settingFitDesc"),
				control: {
					type: "dropdown",
					key: "fit",
					options: { contain: t("fitContain"), cover: t("fitCover") },
				},
			},
			{
				name: t("settingGap"),
				desc: t("settingGapDesc"),
				control: {
					type: "dropdown",
					key: "gap",
					options: { compact: t("gapCompact"), normal: t("gapNormal"), spacious: t("gapSpacious") },
				},
			},
			{
				name: t("settingSub"),
				desc: t("settingSubDesc"),
				control: { type: "toggle", key: "includeSubfolders" },
			},
			{
				name: t("settingGroup"),
				desc: t("settingGroupDesc"),
				control: { type: "toggle", key: "groupByFolder" },
			},
			{
				name: t("settingImagesOnly"),
				desc: t("settingImagesOnlyDesc"),
				control: { type: "toggle", key: "imagesOnly" },
			},
			{
				name: t("settingNoteImages"),
				desc: t("settingNoteImagesDesc"),
				control: { type: "toggle", key: "includeNoteImages" },
			},
			{
				name: t("settingSort"),
				desc: t("settingSortDesc"),
				control: {
					type: "dropdown",
					key: "sort",
					options: { name: t("sortName"), mtime: t("sortMtime"), size: t("sortSize"), note: t("sortNote") },
				},
			},
			{
				name: t("settingInterval"),
				desc: t("settingIntervalDesc"),
				control: { type: "slider", key: "slideshowInterval", min: 1, max: 20, step: 1 },
			},
			{
				name: t("settingLoop"),
				desc: t("settingLoopDesc"),
				control: { type: "toggle", key: "slideshowLoop" },
			},
			{
				name: t("settingLanguage"),
				desc: t("settingLanguageDesc"),
				control: {
					type: "dropdown",
					key: "language",
					options: { auto: t("langAuto"), es: t("langEs"), en: t("langEn") },
				},
			},
			{
				name: t("settingLive"),
				desc: t("settingLiveDesc"),
				control: { type: "toggle", key: "liveUpdate" },
			},
		];
	}

	async setControlValue(key: string, value: unknown): Promise<void> {
		const settings = this.plugin.settings;
		switch (key as keyof PhotoGallerySettings) {
			case "thumbnailSize":
				if (typeof value === "number") settings.thumbnailSize = clampThumb(value);
				break;
			case "slideshowInterval":
				if (typeof value === "number") settings.slideshowInterval = Math.min(20, Math.max(1, Math.round(value)));
				break;
			case "layout":
				if (value === "grid" || value === "masonry") settings.layout = value;
				break;
			case "fit":
				if (value === "contain" || value === "cover") settings.fit = value;
				break;
			case "gap":
				if (value === "compact" || value === "normal" || value === "spacious") settings.gap = value;
				break;
			case "sort":
				if (value === "name" || value === "mtime" || value === "size" || value === "note") settings.sort = value;
				break;
			case "language":
				if (value === "auto" || value === "es" || value === "en") settings.language = value;
				break;
			case "includeSubfolders":
				if (typeof value === "boolean") settings.includeSubfolders = value;
				break;
			case "groupByFolder":
				if (typeof value === "boolean") settings.groupByFolder = value;
				break;
			case "imagesOnly":
				if (typeof value === "boolean") settings.imagesOnly = value;
				break;
			case "includeNoteImages":
				if (typeof value === "boolean") settings.includeNoteImages = value;
				break;
			case "slideshowLoop":
				if (typeof value === "boolean") settings.slideshowLoop = value;
				break;
			case "liveUpdate":
				if (typeof value === "boolean") settings.liveUpdate = value;
				break;
		}
		await this.plugin.saveSettings();
		if (key === "language" && requireApiVersion("1.13.0")) this.update();
	}

	display(): void {
		const { containerEl } = this;
		containerEl.empty();

		new Setting(containerEl)
			.setName(t("settingThumb"))
			.setDesc(t("settingThumbDesc"))
			.addSlider((slider) =>
				slider
					.setLimits(MIN_THUMB, MAX_THUMB, 10)
					.setValue(this.plugin.settings.thumbnailSize)
					.onChange(async (value) => {
						this.plugin.settings.thumbnailSize = clampThumb(value);
						await this.plugin.saveSettings();
					}),
			);

		new Setting(containerEl)
			.setName(t("settingLayout"))
			.setDesc(t("settingLayoutDesc"))
			.addDropdown((dropdown) =>
				dropdown
					.addOption("grid", t("layoutGrid"))
					.addOption("masonry", t("layoutMasonry"))
					.setValue(this.plugin.settings.layout)
					.onChange(async (value) => {
						this.plugin.settings.layout = value as LayoutMode;
						await this.plugin.saveSettings();
					}),
			);

		new Setting(containerEl)
			.setName(t("settingFit"))
			.setDesc(t("settingFitDesc"))
			.addDropdown((dropdown) =>
				dropdown
					.addOption("contain", t("fitContain"))
					.addOption("cover", t("fitCover"))
					.setValue(this.plugin.settings.fit)
					.onChange(async (value) => {
						this.plugin.settings.fit = value as FitMode;
						await this.plugin.saveSettings();
					}),
			);

		new Setting(containerEl)
			.setName(t("settingGap"))
			.setDesc(t("settingGapDesc"))
			.addDropdown((dropdown) =>
				dropdown
					.addOption("compact", t("gapCompact"))
					.addOption("normal", t("gapNormal"))
					.addOption("spacious", t("gapSpacious"))
					.setValue(this.plugin.settings.gap)
					.onChange(async (value) => {
						this.plugin.settings.gap = value as GapMode;
						await this.plugin.saveSettings();
					}),
			);

		new Setting(containerEl)
			.setName(t("settingSub"))
			.setDesc(t("settingSubDesc"))
			.addToggle((toggle) =>
				toggle.setValue(this.plugin.settings.includeSubfolders).onChange(async (value) => {
					this.plugin.settings.includeSubfolders = value;
					await this.plugin.saveSettings();
				}),
			);

		new Setting(containerEl)
			.setName(t("settingGroup"))
			.setDesc(t("settingGroupDesc"))
			.addToggle((toggle) =>
				toggle.setValue(this.plugin.settings.groupByFolder).onChange(async (value) => {
					this.plugin.settings.groupByFolder = value;
					await this.plugin.saveSettings();
				}),
			);

		new Setting(containerEl)
			.setName(t("settingImagesOnly"))
			.setDesc(t("settingImagesOnlyDesc"))
			.addToggle((toggle) =>
				toggle.setValue(this.plugin.settings.imagesOnly).onChange(async (value) => {
					this.plugin.settings.imagesOnly = value;
					await this.plugin.saveSettings();
				}),
			);

		new Setting(containerEl)
			.setName(t("settingNoteImages"))
			.setDesc(t("settingNoteImagesDesc"))
			.addToggle((toggle) =>
				toggle.setValue(this.plugin.settings.includeNoteImages).onChange(async (value) => {
					this.plugin.settings.includeNoteImages = value;
					await this.plugin.saveSettings();
				}),
			);

		new Setting(containerEl)
			.setName(t("settingSort"))
			.setDesc(t("settingSortDesc"))
			.addDropdown((dropdown) =>
				dropdown
					.addOption("name", t("sortName"))
					.addOption("mtime", t("sortMtime"))
					.addOption("size", t("sortSize"))
					.addOption("note", t("sortNote"))
					.setValue(this.plugin.settings.sort)
					.onChange(async (value) => {
						this.plugin.settings.sort = value as SortKey;
						await this.plugin.saveSettings();
					}),
			);

		new Setting(containerEl)
			.setName(t("settingInterval"))
			.setDesc(t("settingIntervalDesc"))
			.addSlider((slider) =>
				slider
					.setLimits(1, 20, 1)
					.setValue(this.plugin.settings.slideshowInterval)
					.onChange(async (value) => {
						this.plugin.settings.slideshowInterval = value;
						await this.plugin.saveSettings();
					}),
			);

		new Setting(containerEl)
			.setName(t("settingLoop"))
			.setDesc(t("settingLoopDesc"))
			.addToggle((toggle) =>
				toggle.setValue(this.plugin.settings.slideshowLoop).onChange(async (value) => {
					this.plugin.settings.slideshowLoop = value;
					await this.plugin.saveSettings();
				}),
			);

		new Setting(containerEl)
			.setName(t("settingLanguage"))
			.setDesc(t("settingLanguageDesc"))
			.addDropdown((dropdown) =>
				dropdown
					.addOption("auto", t("langAuto"))
					.addOption("es", t("langEs"))
					.addOption("en", t("langEn"))
					.setValue(this.plugin.settings.language)
					.onChange(async (value) => {
						this.plugin.settings.language = value as LanguageSetting;
						await this.plugin.saveSettings();
						this.display();
					}),
			);

		new Setting(containerEl)
			.setName(t("settingLive"))
			.setDesc(t("settingLiveDesc"))
			.addToggle((toggle) =>
				toggle.setValue(this.plugin.settings.liveUpdate).onChange(async (value) => {
					this.plugin.settings.liveUpdate = value;
					await this.plugin.saveSettings();
				}),
			);
	}
}
