import type { FitMode, GapMode, LanguageSetting, LayoutMode, PhotoGallerySettings, SortKey } from "./types";
import { MAX_THUMB, MIN_THUMB } from "./types";

export const DEFAULT_SETTINGS: PhotoGallerySettings = {
	thumbnailSize: 180,
	layout: "grid",
	fit: "contain",
	gap: "normal",
	includeSubfolders: true,
	groupByFolder: true,
	imagesOnly: false,
	includeNoteImages: true,
	sort: "name",
	slideshowInterval: 4,
	slideshowLoop: true,
	language: "auto",
	liveUpdate: true,
};

export function clampThumb(size: number): number {
	if (!Number.isFinite(size)) return DEFAULT_SETTINGS.thumbnailSize;
	return Math.min(MAX_THUMB, Math.max(MIN_THUMB, Math.round(size)));
}

export function isSortKey(value: unknown): value is SortKey {
	return value === "mtime" || value === "name" || value === "size" || value === "note";
}

export function isLayoutMode(value: unknown): value is LayoutMode {
	return value === "grid" || value === "masonry";
}

export function isFitMode(value: unknown): value is FitMode {
	return value === "contain" || value === "cover";
}

export function isGapMode(value: unknown): value is GapMode {
	return value === "compact" || value === "normal" || value === "spacious";
}

export function isLanguageSetting(value: unknown): value is LanguageSetting {
	return value === "auto" || value === "es" || value === "en";
}

export function normalizeSettings(raw: unknown): PhotoGallerySettings {
	const data = raw && typeof raw === "object" ? (raw as Partial<PhotoGallerySettings>) : {};
	return {
		thumbnailSize: clampThumb(typeof data.thumbnailSize === "number" ? data.thumbnailSize : DEFAULT_SETTINGS.thumbnailSize),
		layout: isLayoutMode(data.layout) ? data.layout : DEFAULT_SETTINGS.layout,
		fit: isFitMode(data.fit) ? data.fit : DEFAULT_SETTINGS.fit,
		gap: isGapMode(data.gap) ? data.gap : DEFAULT_SETTINGS.gap,
		includeSubfolders: typeof data.includeSubfolders === "boolean" ? data.includeSubfolders : DEFAULT_SETTINGS.includeSubfolders,
		groupByFolder: typeof data.groupByFolder === "boolean" ? data.groupByFolder : DEFAULT_SETTINGS.groupByFolder,
		imagesOnly: typeof data.imagesOnly === "boolean" ? data.imagesOnly : DEFAULT_SETTINGS.imagesOnly,
		includeNoteImages: typeof data.includeNoteImages === "boolean" ? data.includeNoteImages : DEFAULT_SETTINGS.includeNoteImages,
		sort: isSortKey(data.sort) ? data.sort : DEFAULT_SETTINGS.sort,
		slideshowInterval:
			typeof data.slideshowInterval === "number" && data.slideshowInterval >= 1 && data.slideshowInterval <= 60
				? Math.round(data.slideshowInterval)
				: DEFAULT_SETTINGS.slideshowInterval,
		slideshowLoop: typeof data.slideshowLoop === "boolean" ? data.slideshowLoop : DEFAULT_SETTINGS.slideshowLoop,
		language: isLanguageSetting(data.language) ? data.language : DEFAULT_SETTINGS.language,
		liveUpdate: typeof data.liveUpdate === "boolean" ? data.liveUpdate : DEFAULT_SETTINGS.liveUpdate,
	};
}
