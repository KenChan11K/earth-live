# Earth Live

Explore daylight across 7,342 places on a desktop globe. Open index.html in a WebGL browser with all files together. No build or account is required.

- Drag in Free spin to look around. Scroll to zoom. Deep zoom opens the satellite map.
- In Sunlight, drag to turn Earth around its polar axis. The Sun stays on the left. The orbit diagram shows the view from ecliptic north.
- Search by city, region or country code. Each row shows local time at the selected instant.
- Pick a date, scrub the local day or press Play. Go live restores the current instant. On clock changes, missing minutes advance by the gap and repeated minutes use the first occurrence. 24:00 means the next midnight.
- Lighting is calculated. Clouds are illustrative. Satellite images are mosaics captured at different dates and resolutions.

## Privacy

On opening, the browser requests an approximate region and time zone from [GeoJS](https://www.geojs.io/privacy/). GeoJS receives the network IP. The app does not save locations or use GPS. VPNs can change the estimate. Click the clock to switch time sources. Open index.html?geo=off to skip the lookup from the start. Device time and a global view work offline. City searches run locally. Hosting providers receive ordinary web requests. Satellite mode sends your IP and requested tile coordinates to Esri.

## Files and deployment

Keep index.html at the root alongside app.js, cities.js, textures.js, vendor.js, leaflet.css and the notices. For GitHub Pages, publish the root of the main branch. Before public distribution, verify rights for the supplied globe textures and public use of the imagery service, including attribution. Review third-party data handling for your audience.

## Credits

- Natural Earth 1:10m populated places, English names and approximate coordinates. Time zones estimated with tz-lookup and browser time zone data. Boundary areas can be inaccurate.
- Globe textures converted to WebP from the original project assets credited to Blue Marble via three-globe and Three.js examples.
- [Esri World Imagery](https://www.arcgis.com/home/item.html?id=10df2279f9684e4a9f6a7f08febac2a9) and its contributors. Tiles are fetched on demand and excluded from this package.
- Three.js, Leaflet, Astronomy Engine, Lucide and tz-lookup. See NOTICE.txt.

No separate reuse license has been granted for the original application code. Third-party terms remain in effect.
