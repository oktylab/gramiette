# Offline maps

> DO NOT FOLLOW: finished 2026-12-29.

What the owner asked for on 2026-12-29: the map of a place is downloaded once, whole, and nothing is loaded while somebody
looks at it or walks. Released in 1.1.1.

## What it is for the person

- From far away the map is always there, so that a place can be found. Closer than that only downloaded places are drawn.
- A round button floats over each place that is not downloaded and always faces the person. A tap opens a sheet with the
  name, the whole size and the size of each layer. While it downloads the button is a ring that fills, and the sheet shows a
  line for each layer, all of them going at the same time.
- The download goes on behind other apps, with its progress in a notification, and another one when it is done.
- Backup and data has a list of the downloaded maps with their sizes. Each can be deleted.
- A route can only be started where the map is downloaded. Somebody who walks out of it goes on being recorded, and sees
  the round button there. (Decided for the owner, who has been told: half a walk is never lost.)

## What was measured

| | |
| --- | --- |
| Paris, 27 by 27 km, all zooms with the hills | 46 MB over the network |
| what of a street tile the app never draws (shops, house numbers, names in other languages) | 70 % in Paris and Tokyo, 35 % in Algiers |
| allowed by OpenFreeMap for each download | 50 MB, 3,000 tiles, 4 at once, started by a person |
| allowed by Mapterhorn | offline storage, no limit named |
| number of lanes | not in the tiles; Overpass, which has them, does not allow apps |

## Tasks

### 1. A place is one download

**Outcome:** From a point on the map follow a name, an area around it, and the list of what to load, which never goes over what
the service allows, however dense the city.
**Read:** the decisions on the map and the houses.
**Decide:** how large an area is, and what two areas that overlap share.

### 2. The phone keeps it

**Outcome:** What was loaded lies in few files, without what is never drawn, and the map and the houses read from
there. A download that was cut off goes on where it stopped. Deleting one place leaves its neighbour whole.
**Prove:** with the network off, the same picture as before; the time to the first picture before and after.

### 3. The button and the sheet

**Outcome:** The round button, its ring, and the sheet with a line for each layer, in both themes and languages.
**Prove:** pictures at 320 and 390 px and with large text; the ring follows a real download.

### 4. It goes on in the background

**Outcome:** The notification with the progress and the one at the end, on a phone with the screen off.
**Prove:** on a phone, with another app in front for the whole of a download.

### 5. The list of maps

**Outcome:** Backup and data names each downloaded place with its size, and deletes it.

### 6. Start needs the map

**Outcome:** Where the map is missing, the button of a route downloads it instead of starting. The gym, the pool and the
treadmill are not touched.

### 7. The words around it

**Outcome:** A decision that replaces the rule on kept tiles, the privacy page, and the changelog say what is true now.
