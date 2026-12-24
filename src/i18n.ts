import { getLanguage } from "obsidian";
import type { LanguageSetting } from "./types";

export type StringKey =
	| "command"
	| "menu"
	| "noFolder"
	| "missing"
	| "empty"
	| "loading"
	| "count"
	| "search"
	| "searchPlaceholder"
	| "thumbSize"
	| "layout"
	| "layoutGrid"
	| "layoutMasonry"
	| "fit"
	| "fitContain"
	| "fitCover"
	| "gap"
	| "gapCompact"
	| "gapNormal"
	| "gapSpacious"
	| "subfolders"
	| "groupByFolder"
	| "imagesOnly"
	| "noteImages"
	| "sort"
	| "sortMtime"
	| "sortName"
	| "sortSize"
	| "sortNote"
	| "slideshow"
	| "thisFolder"
	| "outsideFolder"
	| "loose"
	| "sources"
	| "openFile"
	| "copyEmbed"
	| "copied"
	| "close"
	| "prev"
	| "next"
	| "zoomIn"
	| "zoomOut"
	| "fitWindow"
	| "actualSize"
	| "play"
	| "pause"
	| "more"
	| "viewOriginal"
	| "metadata"
	| "path"
	| "fileSize"
	| "dimensions"
	| "modified"
	| "created"
	| "unknown"
	| "settingThumb"
	| "settingThumbDesc"
	| "settingLayout"
	| "settingLayoutDesc"
	| "settingFit"
	| "settingFitDesc"
	| "settingGap"
	| "settingGapDesc"
	| "settingSub"
	| "settingSubDesc"
	| "settingGroup"
	| "settingGroupDesc"
	| "settingImagesOnly"
	| "settingImagesOnlyDesc"
	| "settingNoteImages"
	| "settingNoteImagesDesc"
	| "settingSort"
	| "settingSortDesc"
	| "settingInterval"
	| "settingIntervalDesc"
	| "settingLoop"
	| "settingLoopDesc"
	| "settingLanguage"
	| "settingLanguageDesc"
	| "settingLive"
	| "settingLiveDesc"
	| "langAuto"
	| "langEs"
	| "langEn";

type Table = Record<StringKey, string>;

const EN: Table = {
	command: "Show photos in this folder",
	menu: "Show folder photos",
	noFolder: "Select a folder in the file explorer, or open a note that lives in one.",
	missing: "That folder is no longer in this vault.",
	empty: "There are no photos to show here.",
	loading: "Looking for photos…",
	count: "{n} photos",
	search: "Search",
	searchPlaceholder: "File name, path, or note",
	thumbSize: "Size",
	layout: "Layout",
	layoutGrid: "Grid",
	layoutMasonry: "Masonry",
	fit: "Fit",
	fitContain: "Show whole image",
	fitCover: "Crop to fill",
	gap: "Spacing",
	gapCompact: "Compact",
	gapNormal: "Normal",
	gapSpacious: "Spacious",
	subfolders: "Include subfolders",
	groupByFolder: "Group by folder",
	imagesOnly: "Hide captions",
	noteImages: "Include note images",
	sort: "Sort",
	sortMtime: "Last modified",
	sortName: "Name",
	sortSize: "File size",
	sortNote: "Note order",
	slideshow: "Slideshow",
	thisFolder: "This folder",
	outsideFolder: "Linked from notes, stored elsewhere",
	loose: "Stored in this folder, not linked from these notes",
	sources: "Used in notes",
	openFile: "Open file",
	copyEmbed: "Copy embed link",
	copied: "Embed link copied",
	close: "Close",
	prev: "Previous",
	next: "Next",
	zoomIn: "Zoom in",
	zoomOut: "Zoom out",
	fitWindow: "Fit to window",
	actualSize: "Actual size",
	play: "Play",
	pause: "Pause",
	more: "More",
	viewOriginal: "Open original in Obsidian",
	metadata: "Details",
	path: "Path",
	fileSize: "File size",
	dimensions: "Dimensions",
	modified: "Modified",
	created: "Created",
	unknown: "Unknown",
	settingThumb: "Thumbnail size",
	settingThumbDesc: "Default thumbnail size in pixels. The gallery tab can change it too.",
	settingLayout: "Layout",
	settingLayoutDesc: "Grid uses equal tiles. Masonry keeps each photo's aspect ratio.",
	settingFit: "Image fit",
	settingFitDesc: "Show the whole photo, or crop it to fill the thumbnail.",
	settingGap: "Spacing",
	settingGapDesc: "Space between thumbnails.",
	settingSub: "Include subfolders",
	settingSubDesc: "When a gallery opens, also include photos stored in nested folders.",
	settingGroup: "Group by folder",
	settingGroupDesc: "When a gallery opens, split the photos by subfolder.",
	settingImagesOnly: "Hide captions",
	settingImagesOnlyDesc: "When a gallery opens, hide file names and note links under each thumbnail.",
	settingNoteImages: "Include note images",
	settingNoteImagesDesc: "Also show photos that notes in the folder embed or link to, even if the files live elsewhere.",
	settingSort: "Sort",
	settingSortDesc: "Order used when a gallery opens.",
	settingInterval: "Slideshow interval",
	settingIntervalDesc: "Seconds between photos during a slideshow.",
	settingLoop: "Loop slideshow",
	settingLoopDesc: "After the last photo, continue from the first.",
	settingLanguage: "Language",
	settingLanguageDesc: "Language of the gallery interface.",
	settingLive: "Live updates",
	settingLiveDesc: "Refresh open galleries when photos or notes change.",
	langAuto: "Obsidian language",
	langEs: "Spanish",
	langEn: "English",
};

const ES: Table = {
	command: "Mostrar las fotos de esta carpeta",
	menu: "Mostrar fotos de la carpeta",
	noFolder: "Selecciona una carpeta en el explorador, o abre una nota que esté dentro de una.",
	missing: "Esa carpeta ya no está en este vault.",
	empty: "Aquí no hay fotos que mostrar.",
	loading: "Buscando fotos…",
	count: "{n} fotos",
	search: "Buscar",
	searchPlaceholder: "Nombre, ruta o nota",
	thumbSize: "Tamaño",
	layout: "Diseño",
	layoutGrid: "Cuadrícula",
	layoutMasonry: "Mosaico",
	fit: "Encaje",
	fitContain: "Mostrar entera",
	fitCover: "Recortar",
	gap: "Espaciado",
	gapCompact: "Compacto",
	gapNormal: "Normal",
	gapSpacious: "Amplio",
	subfolders: "Incluir subcarpetas",
	groupByFolder: "Agrupar por carpeta",
	imagesOnly: "Ocultar pies",
	noteImages: "Incluir fotos de las notas",
	sort: "Orden",
	sortMtime: "Última modificación",
	sortName: "Nombre",
	sortSize: "Tamaño del archivo",
	sortNote: "Orden de notas",
	slideshow: "Presentación",
	thisFolder: "Esta carpeta",
	outsideFolder: "Enlazadas desde notas, guardadas en otra ruta",
	loose: "Guardada en esta carpeta, sin enlace desde estas notas",
	sources: "Usada en notas",
	openFile: "Abrir archivo",
	copyEmbed: "Copiar enlace de incrustación",
	copied: "Enlace de incrustación copiado",
	close: "Cerrar",
	prev: "Anterior",
	next: "Siguiente",
	zoomIn: "Acercar",
	zoomOut: "Alejar",
	fitWindow: "Ajustar a la ventana",
	actualSize: "Tamaño real",
	play: "Reproducir",
	pause: "Pausa",
	more: "Más",
	viewOriginal: "Abrir el original en Obsidian",
	metadata: "Detalles",
	path: "Ruta",
	fileSize: "Tamaño del archivo",
	dimensions: "Dimensiones",
	modified: "Modificada",
	created: "Creada",
	unknown: "Desconocido",
	settingThumb: "Tamaño de miniatura",
	settingThumbDesc: "Tamaño por defecto de las miniaturas, en píxeles. También se puede cambiar en la pestaña de la galería.",
	settingLayout: "Diseño",
	settingLayoutDesc: "La cuadrícula usa recuadros iguales. El mosaico respeta la proporción de cada foto.",
	settingFit: "Encaje de la imagen",
	settingFitDesc: "Mostrar la foto entera, o recortarla para llenar la miniatura.",
	settingGap: "Espaciado",
	settingGapDesc: "Espacio entre miniaturas.",
	settingSub: "Incluir subcarpetas",
	settingSubDesc: "Al abrir una galería, incluir también las fotos de las carpetas interiores.",
	settingGroup: "Agrupar por carpeta",
	settingGroupDesc: "Al abrir una galería, separar las fotos por subcarpeta.",
	settingImagesOnly: "Ocultar pies",
	settingImagesOnlyDesc: "Al abrir una galería, ocultar el nombre y los enlaces a notas bajo cada miniatura.",
	settingNoteImages: "Incluir fotos de las notas",
	settingNoteImagesDesc: "Mostrar también las fotos que las notas de la carpeta incrustan o enlazan, aunque el archivo esté en otra ruta.",
	settingSort: "Orden",
	settingSortDesc: "Orden usado al abrir una galería.",
	settingInterval: "Intervalo de la presentación",
	settingIntervalDesc: "Segundos entre fotos durante una presentación.",
	settingLoop: "Repetir presentación",
	settingLoopDesc: "Al llegar a la última foto, continuar desde la primera.",
	settingLanguage: "Idioma",
	settingLanguageDesc: "Idioma de la interfaz de la galería.",
	settingLive: "Actualización en vivo",
	settingLiveDesc: "Actualizar las galerías abiertas cuando cambian fotos o notas.",
	langAuto: "Idioma de Obsidian",
	langEs: "Español",
	langEn: "Inglés",
};

let currentLanguage: LanguageSetting = "auto";

export function setLanguageSetting(language: LanguageSetting): void {
	currentLanguage = language;
}

function resolvedLang(): "es" | "en" {
	if (currentLanguage === "es" || currentLanguage === "en") return currentLanguage;
	const locale = (getLanguage() || "en").toLowerCase();
	return locale.startsWith("es") ? "es" : "en";
}

export function t(key: StringKey, vars?: Record<string, string | number>): string {
	const table = resolvedLang() === "es" ? ES : EN;
	let text = table[key] ?? EN[key];
	if (vars) {
		for (const [name, value] of Object.entries(vars)) {
			text = text.replaceAll(`{${name}}`, String(value));
		}
	}
	return text;
}
