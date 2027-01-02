# Wuxi Twin · 无锡漫游

**[Open the online atlas](https://kidultx.github.io/wuxi-twin/)** · **[中文版](README.md)** · [Watch the tour](https://kidultx.github.io/wuxi-twin/#tour) · [Offline use](#offline-use) · [Run from source](#run-from-source) · [Add an attraction](CONTRIBUTING.md)

Wuxi Twin is an open-source digital twin atlas for ten Wuxi attractions. Start beside Taihu Lake, cross Qingming Bridge, explore Nanchang Street, or rise above Lihu. The scenes, map, fonts, previews, and runtime assets are bundled for offline use.

[![Ten-scene Wuxi atlas](docs/atlas.jpg)](https://kidultx.github.io/wuxi-twin/)

## Video tour

<a href="https://kidultx.github.io/wuxi-twin/#tour"><img src="docs/tour.jpg" width="480" alt="Play the Wuxi Twin video tour, starting at Changchun Bridge"></a>

[Watch online](https://kidultx.github.io/wuxi-twin/#tour) · [Download landscape MP4](https://github.com/kidultx/wuxi-twin/releases/download/tour-v1/Wuxi-Twin-PC.mp4) · [Download portrait MP4](https://github.com/kidultx/wuxi-twin/releases/download/tour-v1/Wuxi-Twin-Mobile.mp4)

Both 52.5-second tours feature Mandarin narration, with separate camera framing for desktop and mobile. Use the play button on the atlas to switch formats. The video loads only when the player opens. For offline viewing, download an MP4 from [GitHub Releases](https://github.com/kidultx/wuxi-twin/releases/tag/tour-v1).

## Attractions

| Attraction | Online scene | What to explore |
| --- | --- | --- |
| [Yuantouzhu](scenes/yuantouzhu/README.md) | [Open](https://kidultx.github.io/wuxi-twin/scenes/yuantouzhu/index.html) | Seasons, Changchun Bridge, Taihu boats, and terrain measurement |
| [Lingshan Buddha](scenes/lingshan/README.md) | [Open](https://kidultx.github.io/wuxi-twin/scenes/lingshan/index.html) | Select **Buddha face** to see the brows, lips and hair curls up close |
| [Qingming Bridge](scenes/qingmingqiao/README.md) | [Open](https://kidultx.github.io/wuxi-twin/scenes/qingmingqiao/index.html) | Boat passage, canal views, and Nanchang Street walk |
| [Jichang Garden](scenes/jichang-garden/README.md) | [Open](https://kidultx.github.io/wuxi-twin/scenes/jichang-garden/index.html) | Jinhui Pond, Seven Stars Bridge, and garden fish walk |
| [Star of Taihu](scenes/lihu-wheel/README.md) | [Open](https://kidultx.github.io/wuxi-twin/scenes/lihu-wheel/index.html) | Cabins, lake views, night lighting, and a full wheel ride |
| [Nianhua Bay](scenes/nianhuawan/README.md) | [Open](https://kidultx.github.io/wuxi-twin/scenes/nianhuawan/index.html) | Nianhua Pagoda, Xiangyue Flower Street, and lanterns |
| [Huishan Ancient Town](scenes/huishan-ancient-town/README.md) | [Open](https://kidultx.github.io/wuxi-twin/scenes/huishan-ancient-town/index.html) | Follow Qinyuan Street to the Longtou River and inspect the gates and ancestral halls on the way to Baoshan Bridge |
| [Huishan Mountain](scenes/huishan/README.md) | [Open](https://kidultx.github.io/wuxi-twin/scenes/huishan/index.html) | Follow a simulated 2.75 km trail across all three peaks |
| [Nanchang Street](scenes/nanchang-street/README.md) | [Open](https://kidultx.github.io/wuxi-twin/scenes/nanchang-street/index.html) | Walk the 1.32 km pedestrian section from Kuatang Bridge or explore the full 5.23 km street from Nanchang Bridge |
| [Xuelang Mountain](scenes/xuelang-mountain/README.md) | [Open](https://kidultx.github.io/wuxi-twin/scenes/xuelang-mountain/index.html) | Take an 82-second flight over lavender fields and tea gardens, then see the imperial teahouse reflected in the summit pool |

## Multilingual interface

The atlas and all digital twin scenes include a language switch in the upper navigation. Choose **EN** for English or **中** for Chinese. The preference is saved in the browser and applies across scenes.

## Offline use

Run `npm run build`, then open `dist/index.html`. Keep the homepage and `scenes/` directory together. WebGL 2 enables live 3D rendering. Static previews remain available when graphics acceleration is unavailable.

- Drag the atlas and use the wheel or pinch gesture to zoom.
- Select a landmark, then choose **Enter 3D scene**.
- Use the scene switcher beside the Wuxi Twin mark to move between attractions.
- Download a standalone HTML scene from the atlas. The downloaded file embeds its scene assets and hides the atlas navigation.
- On Nanchang Street, start **Street walk** and choose **Old street** or **Full street**. Here and in both Huishan scenes, press **M** to jump to a stop on the map or use the speed control to walk at 4×, 12× or 32×.

## Run from source

Node.js 22 or 24 is recommended.

```sh
git clone https://github.com/kidultx/wuxi-twin.git
cd wuxi-twin
npm ci
npm run build
```

Open `dist/index.html`, or run `npm start` and visit [127.0.0.1:4173](http://127.0.0.1:4173/). The build is self-contained and does not require map keys, remote tiles, or Python.

| Command | Purpose |
| --- | --- |
| `npm test` | Rebuild and validate coordinates, HTTP preview, models, ten-scene navigation, responsive layout, standalone downloads, WebGL fallback, and the Jichang Garden interaction checks |
| `npm run test:tours` | Run the shared guided routes at their real playback speed |
| `npm run models -- --check` | Validate the 18 tracked GLB files |
| `npm run deploy` | Build and publish the GitHub Pages branch |

## GitHub Pages

The source lives on `main`. `npm run deploy` rebuilds the site and publishes the static distribution to `gh-pages`.

- Repository: [github.com/kidultx/wuxi-twin](https://github.com/kidultx/wuxi-twin)
- Live atlas: [kidultx.github.io/wuxi-twin](https://kidultx.github.io/wuxi-twin/)

## Project structure

```text
portal/           city atlas, attraction directory, geography, and label layout
scenes/           source, assets, models, previews, and notes for each attraction
shared/           shared viewer, language switch, navigation, and rendering helpers
scripts/          discovery, builds, exports, validation, and browser tests
docs/             viewer API, attribution, and preview documentation
```

## Data boundary and license

This is a digital twin prototype for exploration and open-source development. Terrain, buildings, vegetation, lighting, boats, rides, and operational states are approximations or simulations. The scenes use local data and procedural models. They do not connect to live sensors and are unsuitable for navigation, engineering measurement, or operations decisions.

Original code, landmark illustrations, and parameterized models use [MIT](LICENSE). Map data comes from © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under ODbL 1.0. See [Attribution](docs/ATTRIBUTION.md) for terrain, skies, fonts, and third-party libraries.
