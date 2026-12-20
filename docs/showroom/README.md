# Guided RestGro showroom

[Watch the silent 30-second preview](walkthrough.mp4) of all seven forward journeys, including the return to the entrance.

Build with `npm run build`, start with `npm start`, and choose **Explore Our Showroom** on the homepage. A link like `/#showroom/reception` opens a particular stop. The showroom replaces only the home hero. The main menu, contact controls, divisions and page sections remain accessible.

## Navigation

- Select a department, follow the orange button, swipe horizontally, or use Left and Right or WASD with focus inside the tour. Vertical gestures and Up and Down scroll the page.
- Use **View more equipment** or **View services** to scroll to the matching homepage section. The section has a link to the full catalog or services page. Scrolling keeps the current showroom URL. The browser's Back button restores the stop after visiting a separate page.
- Product pins open a detail dialog with the catalog photo. Service and brand pins open preview dialogs with a link to the relevant page. The labels below each scene are equivalent controls.
- Escape closes the product dialog. With the tour focused, Escape or **Exit showroom** restores the original hero. The tour has no audio or speech synthesis.

## Entrance and exit

The home button starts a pair of hinged glass doors. The doors cover the hero while the entrance image decodes, then open over the tour. Escape cancels a pending entry. On exit the doors close before the hero returns and keyboard focus goes back to the button. Direct links and browser history bypass the door animation.

Matt and Coolio have text balloons at the entrance and reception. They appear beside the hosts on desktop and below the scene on phones. See `entry.css` for the panels, buttons, pin positions and reduced motion rules. The [opening frame](doors.jpg) shows the transition in progress. The video preview above covers the camera journeys only.

## How it works

`src/components/home/Hero.tsx` supplies the original homepage hero to `Showroom.tsx`. This client wrapper loads the tour on demand, preserves the homepage during the first image load and manages the active hash. The idle homepage loads no MP4s. The seven stops and hotspot positions are in `src/components/showroom/plan.ts`. Coordinates refer to the full scene before cropping. `Directory.tsx` supplies the product and service controls.

`Tour.tsx` keeps the current picture on screen until the first video frame can be presented. The incoming WebP is mounted in the same frame as the video. After both image decode and playback finish, its opacity rises over 170 ms while the clip holds the last frame. React retains that same picture when removing the video and outgoing still. An interrupted video, a blocked play request or eight seconds without playback progress falls back to the destination picture. Reduced motion and supported data saver settings use stills. Previous plays a separately encoded return trip. A department selection follows the shortest route around the ring, with multi-stop trips running at 1.45× speed. Skip lands directly at the chosen stop. With motion reduction on, the opacity change is instant.

The shared frame in `tour.css` fills the hero width and crops the media and pins together. On narrow screens the toolbar moves outside the image. A mobile source is selected at 600 CSS pixels and below. The next WebP may preload at low priority while a stop is open. Only the current leg of a journey loads.

## Media and editing

- `public/showroom/` contains seven generated views at 1672 × 941 and 960 pixels wide. These illustrate the business and product types. The individual catalog photos are the product references. Matt Nemeth and Coolio are based on the supplied portrait and RestGro assets.
- The seven stops are linked by fourteen silent H.264 videos, each with a 1600 × 900 and 960 × 540 version at 30 fps. The approach takes 6.4 seconds, the return to the entrance from reception takes 5.2 seconds and every turn takes 4 seconds, including a final 12-frame hold. The preview in this folder concatenates the small forward clips. The homepage only requests clips on the selected route.
- `scripts/showroom-camera.cpp` renders the frames offline. The entrance camera travels 5.60 virtual metres past the doorway and between the display aisles. The counter uses a second, closer texture projection as the camera approaches reception. The other moves use a turning camera and depth meshes for the illustrated surfaces. Recesses, dividers, rails, reflections and shifting highlights provide parallax. A short simulated shutter samples three positions per frame during turns.
- [Meet Matt and Coolio](../../public/showroom/entrance-to-reception.mp4) includes a silent exchange rendered by `scripts/reception-motion.h`. Coolio looks at Matt and gestures. Matt stays facing forward as he speaks, with a small lift of his clasped hands. Both settle back into the original reception pose. The last part of the camera move uses the unmodified reception texture. The separate return take omits the exchange. The clean background in `scripts/reception-background.webp` fills the areas revealed by motion during rendering and stays out of the browser. Rebuild just this approach with `node scripts/showroom-clips.mjs entrance --approach`.
- This is a guided simulation. The interiors use projected illustrations and approximate depths. Some edge stretching and texture seams can appear as the camera moves, especially near the reception counter. The hosts use hand-timed gestures and mouth shapes derived from the reception illustration. Small artifacts can be visible around moving silhouettes. All other stops are stills. The individual bays are arranged for the tour and do not represent an architectural survey of RestGro.
- Replace both WebP sizes for a new composition and review the pin positions. To rebuild all matching clips, run `node scripts/showroom-clips.mjs` with g++ and FFmpeg including libx264 on PATH. The `CXX` and `FFMPEG` variables can point to the executables. Run `node scripts/showroom-clips.mjs --proof` to inspect 21 views of the approach and nine per other route in `.crawl/` before encoding. To rebuild only selected journeys, append their starting stop names. Selecting a starting stop also generates the reverse film for that pair. Changing a still affects both adjoining pairs. Adjust the surface coordinates in the renderer to match any new composition.
- The static production build is in `out/`. Serve the entire tree with MP4 byte ranges and the correct WebP and MP4 MIME types. Revalidate HTML and any media replaced under the same filenames.

## Verification

Run `npm run typecheck`, `npm run build` and `npm run test:e2e -- --workers=1`. The showroom tests exercise desktop and emulated touch controls, browser Back, every forward clip, reduced motion, product photos, service links, silent playback, scrolling, skipping, reverse travel, selecting distant stops and playback failure. One test delays the reception image past the end of the clip, checks the position of both layers and verifies that the decoded image survives removal of the clip.

### Local playback measurements

Before the forward-facing Matt revision, the animated approach alone took 65 ms to present its first frame at 1440 × 900 and 42 ms at an emulated 390 × 844 in one local Edge run on the production export. The browser reported 0 of 192 frames dropped on desktop and 1 of 192 on the phone viewport. The encoded files are 5.55 MB and 2.49 MB respectively. Comparing the final frame with the matching WebP at each size gave the closest alignment at zero horizontal and vertical pixel offset. Compression and resampling still change individual pixel colors.

Before the entrance artwork update, one pass through all seven forward clips on the local production export in headless Edge gave these measurements. Time to the first video frame was measured from button activation to the first video frame callback. Dropped frames are reported by `getVideoPlaybackQuality()`. Mobile used an emulated touch viewport on the same computer. Results will vary with device, browser and network.

| Viewport | First video frame | Dropped frames | Encoded video per journey |
| --- | --- | --- | --- |
| 1440 × 900 | 44–64 ms | 0 of 876 | 2.94–4.75 MB |
| 390 × 844 | 35–53 ms | 2 of 876 | 1.24–2.12 MB |

The closer reception counter required rebuilding the two adjacent routes in both directions and at both sizes. The full set of clips occupies 74.5 MB on disk. The preview runs for 30.4 seconds without an audio track.

### Captures

| View | Desktop | Phone |
| --- | --- | --- |
| Homepage hero | [Desktop](hero-1440.jpg) | [Phone](hero-390.jpg) |
| Entrance | [Desktop](entrance-1440.jpg) | [Phone](entrance-390.jpg) |
| Reception | [Desktop](reception-1440.jpg) | [Phone](reception-390.jpg) |
| Equipment | [Desktop](equipment-1440.jpg) | [Phone](equipment-390.jpg) |
