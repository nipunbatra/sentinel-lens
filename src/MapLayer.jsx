import React, { useEffect, useState } from 'react'
import { World, XYZ, oam } from './CompareImagery'
import { mapFrame, mapTransform } from './gridCamera'
import './mapLayer.css'
// Keep the previous tiles moving with the raster layers during a gesture.
// Fetch the next viewport only once the camera settles.
export default function MapLayer({ view, source, custom }) {
  const world = source === 'world'
  const [map, set] = useState(() => mapFrame(view, world))
  useEffect(() => {
    const next = mapFrame(view, world)
    if (['w', 'h', 'x', 'y', 'z'].every((key) => map[key] === next[key])) return
    const handle = setTimeout(() => set(next), 150)
    return () => clearTimeout(handle)
  }, [view, world, map])
  return (
    <div
      className="grid-map"
      style={{ width: map.w, height: map.h, transform: mapTransform(view, map) }}
    >
      {world ? (
        <World view={map} />
      ) : (
        <XYZ view={map} source={source === 'open' ? oam : custom.url} externalCredit />
      )}
    </div>
  )
}
