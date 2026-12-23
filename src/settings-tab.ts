import { App, PluginSettingTab, Setting } from "obsidian";
import { t } from "./i18n";
import type PhotoGalleryPlugin from "./main";
import { clampThumb } from "./settings";
import type { FitMode, GapMode, LanguageSetting, LayoutMode, SortKey } from "./types";
import { MAX_THUMB, MIN_THUMB } from "./types";

export class PhotoGallerySettingTab extends PluginSettingTab {
	plugin: PhotoGalleryPlugin;

	constructor(app: App, plugin: PhotoGalleryPlugin) {
		super(app, plugin);
		this.plugin = plugin;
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
					.setDynamicTooltip()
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
					.setDynamicTooltip()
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
