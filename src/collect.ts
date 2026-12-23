import { TFile, TFolder, normalizePath, type App } from "obsidian";
import { LARGE_NOTE_BYTES, type GalleryItem, type SortKey } from "./types";

const PHOTO_EXTENSIONS = ["png", "jpg", "jpeg", "gif", "webp", "bmp", "svg", "avif", "heic", "heif"];

export function isPhotoFile(file: TFile): boolean {
	return PHOTO_EXTENSIONS.includes(file.extension.toLowerCase());
}

function folderContains(file: TFile, folder: TFolder, recursive: boolean): boolean {
	if (file.parent === folder) return true;
	if (!recursive) return false;
	const root = folder.path === "/" || folder.path === "";
	if (root) return true;
	return file.path.startsWith(`${folder.path}/`);
}

function cleanTarget(raw: string): string | null {
	let value = raw.trim();
	if (!value) return null;
	if (value.startsWith("<") && value.endsWith(">")) value = value.slice(1, -1).trim();
	if (/^(https?:|data:|obsidian:)/i.test(value)) return null;
	const hash = value.indexOf("#");
	if (hash >= 0) value = value.slice(0, hash);
	const query = value.indexOf("?");
	if (query >= 0) value = value.slice(0, query);
	try {
		value = decodeURIComponent(value);
	} catch {
		// Leave the path unchanged when it is not URI-encoded.
	}
	value = value.trim();
	return value || null;
}

function wikiTargets(markdown: string): string[] {
	const targets: string[] = [];
	let from = 0;
	while (from < markdown.length) {
		const open = markdown.indexOf("[[", from);
		if (open < 0) break;
		const close = markdown.indexOf("]]", open + 2);
		if (close < 0) break;
		const inner = markdown.slice(open + 2, close);
		const path = inner.split("|")[0] ?? "";
		const cleaned = cleanTarget(path);
		if (cleaned) targets.push(cleaned);
		from = close + 2;
	}
	return targets;
}

function markdownTargets(markdown: string): string[] {
	const targets: string[] = [];
	let from = 0;
	while (from < markdown.length) {
		const marker = markdown.indexOf("](", from);
		if (marker < 0) break;
		const close = markdown.indexOf(")", marker + 2);
		if (close < 0) break;
		const inner = markdown.slice(marker + 2, close).trim();
		const path = inner.split(/\s+/)[0] ?? "";
		const cleaned = cleanTarget(path);
		if (cleaned) targets.push(cleaned);
		from = close + 1;
	}
	return targets;
}

function resolvePhoto(app: App, note: TFile, target: string): TFile | null {
	const linked = app.metadataCache.getFirstLinkpathDest(target, note.path);
	if (linked instanceof TFile && isPhotoFile(linked)) return linked;

	const relative = target.replace(/^\.\//, "");
	const besideNote = note.parent ? `${note.parent.path}/${relative}` : relative;
	const local = app.vault.getAbstractFileByPath(normalizePath(besideNote));
	if (local instanceof TFile && isPhotoFile(local)) return local;

	const fromRoot = app.vault.getAbstractFileByPath(normalizePath(relative));
	if (fromRoot instanceof TFile && isPhotoFile(fromRoot)) return fromRoot;
	return null;
}

function remember(
	index: Map<string, GalleryItem>,
	file: TFile,
	note: TFile | null,
	order: number,
): void {
	let item = index.get(file.path);
	if (!item) {
		item = { file, sources: [], noteOrder: Number.POSITIVE_INFINITY };
		index.set(file.path, item);
	}
	if (!note) return;
	if (!item.sources.some((source) => source.note.path === note.path)) {
		item.sources.push({ note, index: order });
	}
	if (order < item.noteOrder) item.noteOrder = order;
}

export async function collectImages(
	app: App,
	folder: TFolder,
	includeSubfolders: boolean,
	includeNoteImages: boolean,
): Promise<GalleryItem[]> {
	const index = new Map<string, GalleryItem>();
	const notes: TFile[] = [];

	for (const file of app.vault.getFiles()) {
		if (!folderContains(file, folder, includeSubfolders)) continue;
		if (isPhotoFile(file)) remember(index, file, null, 0);
		if (file.extension.toLowerCase() === "md") notes.push(file);
	}

	if (!includeNoteImages) return [...index.values()];

	for (const note of notes) {
		const cache = app.metadataCache.getFileCache(note);
		const cached = [...(cache?.embeds ?? []), ...(cache?.links ?? [])];
		cached.forEach((ref, order) => {
			const photo = resolvePhoto(app, note, ref.link);
			if (photo) remember(index, photo, note, order);
		});

		if (note.stat.size > LARGE_NOTE_BYTES) continue;
		try {
			const markdown = await app.vault.cachedRead(note);
			const extras = [...wikiTargets(markdown), ...markdownTargets(markdown)];
			extras.forEach((target, order) => {
				const photo = resolvePhoto(app, note, target);
				if (photo) remember(index, photo, note, cached.length + order);
			});
		} catch {
			// Cached metadata already contributed what Obsidian indexed.
		}
	}

	return [...index.values()];
}

export function sortItems(items: GalleryItem[], sort: SortKey): GalleryItem[] {
	const copy = [...items];
	copy.sort((left, right) => {
		if (sort === "name") {
			return left.file.path.localeCompare(right.file.path, undefined, { sensitivity: "base" });
		}
		if (sort === "size") {
			return right.file.stat.size - left.file.stat.size || left.file.path.localeCompare(right.file.path);
		}
		if (sort === "note") {
			if (left.noteOrder !== right.noteOrder) return left.noteOrder - right.noteOrder;
			return left.file.path.localeCompare(right.file.path, undefined, { sensitivity: "base" });
		}
		return right.file.stat.mtime - left.file.stat.mtime || left.file.path.localeCompare(right.file.path);
	});
	return copy;
}

export function itemMatchesQuery(item: GalleryItem, query: string): boolean {
	const needle = query.trim().toLowerCase();
	if (!needle) return true;
	if (item.file.name.toLowerCase().includes(needle)) return true;
	if (item.file.path.toLowerCase().includes(needle)) return true;
	return item.sources.some((source) => {
		return source.note.path.toLowerCase().includes(needle) || source.note.basename.toLowerCase().includes(needle);
	});
}

export function folderGroupKey(file: TFile, galleryFolderPath: string): string {
	const parent = file.parent?.path ?? "";
	if (!galleryFolderPath) return parent;
	if (parent === galleryFolderPath) return galleryFolderPath;
	if (parent.startsWith(`${galleryFolderPath}/`)) return parent;
	return "__elsewhere__";
}
