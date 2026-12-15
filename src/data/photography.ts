/**
 * Photography & photo editing.
 *
 * HOW TO ADD YOUR OWN PHOTOS
 * 1. Drop the image into  public/images/photography/  (JPG or WebP, long edge ~2000px is plenty).
 * 2. Add an entry below with its exact pixel width and height (macOS: `sips -g pixelWidth -g pixelHeight file.jpg`).
 *    The width/height keep the masonry grid from jumping while images load.
 * 3. Optional: fill in `exif` (camera settings) and `edit` (how you edited it). Empty fields are simply hidden.
 *
 * The order here is the order on the page. Titles, captions and edit notes below are
 * first drafts describing each image — rewrite them in your own words.
 */

export type PhotoCategory = "Macro" | "Night" | "Landscape" | "Nature" | "Still life";

export type Photo = {
  src: string;
  width: number;
  height: number;
  title: string;
  caption: string;
  category: PhotoCategory;
  /** How the photo was edited (tools, look, adjustments). */
  edit?: string;
  /** Camera settings, if you know them. */
  exif?: {
    camera?: string;
    lens?: string;
    focal?: string;
    aperture?: string;
    shutter?: string;
    iso?: string;
  };
};

export const photos: Photo[] = [
  {
    src: "/images/photography/periwinkle-rain-macro.jpg",
    width: 1506,
    height: 2000,
    title: "After the Rain",
    caption: "Periwinkle blossoms beaded with rain, lit close against the dark.",
    category: "Macro",
    edit: "Crushed blacks, cool whites, lifted greens in the flower centres.",
  },
  {
    src: "/images/photography/light-trails.jpg",
    width: 1457,
    height: 1009,
    title: "Night Traffic",
    caption: "Long exposure on a curve — headlights and tail lights drawn into ribbons.",
    category: "Night",
    edit: "Deep navy sky, warmed highlights, tail-light reds pushed.",
  },
  {
    src: "/images/photography/backlit-leaves.jpg",
    width: 643,
    height: 1152,
    title: "Backlit",
    caption: "Leaves held up against a bright, overcast sky.",
    category: "Nature",
    edit: "High-key sky, rich greens, soft edge vignette.",
  },
  {
    src: "/images/photography/dragonfly.jpg",
    width: 1234,
    height: 848,
    title: "Resting Dragonfly",
    caption: "A dragonfly pausing on a rusted wire, the garden melting into bokeh.",
    category: "Macro",
    edit: "Boosted orange and wing detail, cooled the background blues.",
  },
  {
    src: "/images/photography/bamboo-weir.jpg",
    width: 2000,
    height: 1506,
    title: "Bamboo Weir",
    caption: "Monsoon water spilling over a small weir, walled in by bamboo.",
    category: "Landscape",
    edit: "Heavy vignette to frame the stream, warm water against deep greens.",
  },
  {
    src: "/images/photography/sunflower.jpg",
    width: 821,
    height: 1091,
    title: "Sunflower",
    caption: "A single sunflower in low-key light.",
    category: "Still life",
    edit: "Dark backdrop, saturated petals, sharpened seed head.",
  },
  {
    src: "/images/photography/periwinkle-night.jpg",
    width: 1506,
    height: 2000,
    title: "Night Bloom",
    caption: "The whole periwinkle plant, picked out of the night by a single light.",
    category: "Night",
    edit: "Shadows pulled to black so the flowers float.",
  },
];
