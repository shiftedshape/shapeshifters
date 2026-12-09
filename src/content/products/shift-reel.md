---
title: "Shift Reel"
category: webgl
tools:
  - framer
  - code
summary: "WebGL · lens carousel, horizontal or vertical"
excerpt: "Thumbnails drift by in a slow loop. Hover and the edges magnify, bend and blur like a lens; drag to throw the strip and it waves with the speed."
free: false
color: lime
motif: lines
cover: /images/products/shift-reel/01.webp
demoUrl: "/demos/shift-reel/embed/"
previewUrl: "/demos/shift-reel/"
demoEmbed: true
demoAspect: "16/9"
gallery:
  - image: /images/products/shift-reel/01.webp
    alt: "Shift Reel · horizontal strip with the lens on"
  - image: /images/products/shift-reel/02.webp
    alt: "Shift Reel · full-height vertical hero, two lanes"
inside:
  - count: "1"
    label: "Framer component"
    text: "Paste one file, set every option in the properties panel."
  - count: "1"
    label: "JavaScript version"
    text: "For any website. Plain WebGL2, no dependencies, about 7 KB gzipped."
  - count: "2"
    label: "Layouts"
    text: "A horizontal strip, or a full-height vertical column with 1 to 3 lanes."
specs:
  - label: "Tech"
    value: "WebGL2, one shader, no dependencies"
  - label: "Performance"
    value: "Pauses off screen, respects reduced motion"
  - label: "Images"
    value: "Your own, any size; cropped to fill each card"
featured: false
comingSoon: true
order: 13
---

A carousel for hero sections and project strips. At rest the thumbnails drift by in a slow loop. Hover it and a lens wakes up: the cards at the edges grow, bend and blur, and a liquid ripple follows the pointer. Grab it and throw it, and the strip waves and smears with its speed before it settles back.

## Two layouts

- **Horizontal**: a strip across the page, fading out at the sides
- **Vertical**: a full-height column for a hero, fading out at the top and bottom, with up to three lanes that can run in opposite directions

## Everything is a setting

Speed and how much it slows on hover, lens strength at rest and on hover, edge blur, ripple, wave, twist and motion blur, card size, gap, corner radius, lanes and their stagger.

## Details

- Not clickable by design: it's a moving picture, so it never fights your links
- Touch friendly: horizontal reels drag sideways while the page still scrolls; vertical reels leave vertical swipes to the page
- Pauses when it's off screen or the tab is hidden, and stops rotating for visitors who prefer reduced motion
- Falls back to a plain row of images where WebGL2 isn't available

## What's included

- Framer component with every setting in the properties panel
- JavaScript version for any website, no dependencies
- A playground to try settings and copy the config
