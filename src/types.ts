import type { TFile } from "obsidian";

export type SortKey = "mtime" | "name" | "size" | "note";
export type LayoutMode = "grid" | "masonry";
export type FitMode = "contain" | "cover";
export type GapMode = "compact" | "normal" | "spacious";
export type LanguageSetting = "auto" | "es" | "en";

export interface PhotoGallerySettings {
	thumbnailSize: number;
	layout: LayoutMode;
	fit: FitMode;
	gap: GapMode;
	includeSubfolders: boolean;
	groupByFolder: boolean;
	imagesOnly: boolean;
	includeNoteImages: boolean;
	sort: SortKey;
	slideshowInterval: number;
	slideshowLoop: boolean;
	language: LanguageSetting;
	liveUpdate: boolean;
}

export interface GalleryViewState {
	folderPath: string;
	includeSubfolders: boolean;
	groupByFolder: boolean;
	imagesOnly: boolean;
	includeNoteImages: boolean;
	sort: SortKey;
	thumbnailSize: number;
	layout: LayoutMode;
	fit: FitMode;
	gap: GapMode;
	query: string;
}

export interface ImageSource {
	note: TFile;
	index: number;
}

export interface GalleryItem {
	file: TFile;
	sources: ImageSource[];
	noteOrder: number;
}

export const VIEW_TYPE = "photo-gallery";
export const MIN_THUMB = 80;
export const MAX_THUMB = 480;
export const LARGE_NOTE_BYTES = 1_500_000;
