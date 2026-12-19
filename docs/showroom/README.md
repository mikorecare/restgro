# Guided RestGro showroom

[Watch the silent 29-second preview](walkthrough.mp4) of all seven forward journeys, including the return to the entrance.

Build with `npm run build`, start with `npm start`, and choose **Explore Our Showroom** on the homepage. A link like `/#showroom/reception` opens a particular stop. The showroom replaces only the home hero. The main menu, contact controls, divisions and page sections remain accessible.

## Navigation

- Select a department, follow the orange button, swipe horizontally, or use Left and Right or WASD with focus inside the tour. Vertical gestures and Up and Down scroll the page.
- Use **View more equipment** or **View services** to scroll to the matching homepage section. The section has a link to the full catalog or services page. Scrolling keeps the current showroom URL. The browser's Back button restores the stop after visiting a separate page.
- Product pins open a detail dialog with the catalog photo. Service pins lead to the individual service. The labels below each scene are equivalent controls.
- Escape closes the product dialog. With the tour focused, Escape or **Exit showroom** restores the original hero. The tour has no audio or speech synthesis.

## How it works

`src/components/home/Home.tsx` supplies the original homepage hero to `Showroom.tsx`. This client wrapper loads the tour on demand, preserves the homepage during the first image load and manages the active hash. The idle homepage loads no MP4s. The seven stops and hotspot positions are in `src/components/showroom/plan.ts`. Coordinates refer to the full scene before cropping. `Directory.tsx` supplies the product and service controls.

`Tour.tsx` keeps the current picture on screen until the first video frame can be presented. The incoming WebP is mounted in the same frame as the video. After both image decode and playback finish, its opacity rises over 170 ms while the clip holds the last frame. React retains that same picture when removing the video and outgoing still. An interrupted video, a blocked play request or eight seconds without playback progress falls back to the destination picture. Reduced motion and supported data saver settings use stills. Previous plays a separately encoded return trip. A department selection follows the shortest route around the ring, with multi-stop trips running at 1.45× speed. Skip lands directly at the chosen stop. With motion reduction on, the opacity change is instant.

The shared frame in `tour.css` fills the hero width and crops the media and pins together. On narrow screens the toolbar moves outside the image. A mobile source is selected at 600 CSS pixels and below. The next WebP may preload at low priority while a stop is open. Only the current leg of a journey loads.

## Media and editing

- `public/showroom/` contains seven generated views at 1672 × 941 and 960 pixels wide. These illustrate the business and product types. The individual catalog photos are the product references. Matt Nemeth and Coolio are based on the supplied portrait and RestGro assets.
- The seven stops are linked by fourteen silent H.264 videos, each with a 1600 × 900 and 960 × 540 version at 30 fps. The entrance takes 5.2 seconds and every turn takes 4 seconds, including a final 12-frame hold. The preview in this folder concatenates the small forward clips. The homepage only requests clips on the selected route.
- `scripts/showroom-camera.cpp` renders the frames offline. The entrance camera travels 7.78 virtual metres past the doorway and between the display aisles. The counter uses a second, closer texture projection as the camera approaches reception. The other moves use a turning camera and depth meshes for the illustrated surfaces. Recesses, dividers, rails, reflections and shifting highlights provide parallax. A short simulated shutter samples three positions per frame during turns.
- This is a guided simulation. The interiors use projected illustrations and approximate depths. Some edge stretching and texture seams can appear as the camera moves, especially near the reception counter. The hosts and equipment remain still. The individual bays are arranged for the tour and do not represent an architectural survey of RestGro.
- Replace both WebP sizes for a new composition and review the pin positions. To rebuild all matching clips, run `node scripts/showroom-clips.mjs` with g++ and FFmpeg including libx264 on PATH. The `CXX` and `FFMPEG` variables can point to the executables. Run `node scripts/showroom-clips.mjs --proof` to inspect nine views per route in `.crawl/` before encoding. To rebuild only selected journeys, append their starting stop names. Selecting a starting stop also generates the reverse film for that pair. Changing a still affects both adjoining pairs. Adjust the surface coordinates in the renderer to match any new composition.
- The static production build is in `out/`. Serve the entire tree with MP4 byte ranges and the correct WebP and MP4 MIME types. Revalidate HTML and any media replaced under the same filenames.

## Verification

Run `npm run typecheck`, `npm run build` and `npm run test:e2e -- --workers=1`. The showroom tests exercise desktop and emulated touch controls, browser Back, every forward clip, reduced motion, product photos, service links, silent playback, scrolling, skipping, reverse travel, selecting distant stops and playback failure. One test delays the reception image past the end of the clip, checks the position of both layers and verifies that the decoded image survives removal of the clip.

### Local playback measurements

One pass through all seven forward clips on the local production export in headless Edge gave these measurements. Time to the first video frame was measured from button activation to the first video frame callback. Dropped frames are reported by `getVideoPlaybackQuality()`. Mobile used an emulated touch viewport on the same computer. Results will vary with device, browser and network.

| Viewport | First video frame | Dropped frames | Encoded video per journey |
| --- | --- | --- | --- |
| 1440 × 900 | 44–64 ms | 0 of 876 | 2.94–5.14 MB |
| 390 × 844 | 35–53 ms | 2 of 876 | 1.24–2.23 MB |

All nine browser tests passed on the static export. All 28 files were also decoded and checked against the corresponding start and end WebPs. The full set of clips occupies 74.4 MB on disk. The preview runs for 29.2 seconds without an audio track.

### Captures

| View | Desktop | Phone |
| --- | --- | --- |
| Homepage hero | [Desktop](hero-1440.jpg) | [Phone](hero-390.jpg) |
| Entrance | [Desktop](entrance-1440.jpg) | [Phone](entrance-390.jpg) |
| Reception | [Desktop](reception-1440.jpg) | [Phone](reception-390.jpg) |
| Equipment | [Desktop](equipment-1440.jpg) | [Phone](equipment-390.jpg) |
