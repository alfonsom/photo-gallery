# Photo Gallery

Browse a vault folder as a photo gallery. The gallery can show the image files in that folder, nested folders, and photos that the folder's notes embed or link to.

## Use

1. Right-click a folder in the file explorer and choose **Show folder photos**.
2. Or run **Show photos in this folder** from the command palette.

The gallery tab lets you change thumbnail size, layout, fit, spacing, grouping, search, sort, and start a slideshow. Click a thumbnail to open the viewer: arrow keys move between photos, `+` / `-` zoom, `0` fits the window, `1` shows actual size, Space starts or pauses the slideshow, and Esc closes it.

## Inspiration

The idea of opening a folder as a gallery, including images linked from its notes, was inspired by [Folder Image Gallery](https://github.com/unagitechlab/folder-image-gallery). Photo Gallery is an independent implementation.

## Manual install

Copy `main.js`, `manifest.json`, and `styles.css` into `.obsidian/plugins/photo-gallery/` and enable **Photo Gallery** under Settings → Community plugins.

## Development

```bash
npm install
npm run dev
```

`npm run build` writes the production `main.js`.

## Privacy

This plugin makes no network requests and collects no data. It only reads notes and images already in the vault.

## License

MIT

## Support

<a href='https://ko-fi.com/L3X02CZDI5' target='_blank'><img height='36' style='border:0px;height:36px;' src='https://storage.ko-fi.com/cdn/kofi6.png?v=6' border='0' alt='Buy Me a Coffee at ko-fi.com' /></a>
