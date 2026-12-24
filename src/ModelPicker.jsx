import { usesNir } from './pixels'
import React from 'react'
import { CaretDown, Cpu } from '@phosphor-icons/react'

export const names = {
  rgb: 'Real-ESRGAN',
  quick: 'QuickSRNet Small',
  srnet: 'SRNet',
  plus: 'Real-ESRGAN x4+',
  opensr: 'OpenSR GAN',
  sen2sr: 'SEN2SR Lite',
  bicubic: 'Bicubic',
}

export default function ModelPicker({ model, setModel, label = 'Super-resolution model' }) {
  return (
    <div className="model-pick">
      <Cpu size={21} />
      <b>{names[model]}</b>
      <span>{usesNir(model) ? 'RGB + NIR' : 'RGB'}</span>
      <CaretDown size={16} />
      <select aria-label={label} value={model} onChange={(e) => setModel(e.target.value)}>
        <ModelOptions />
      </select>
    </div>
  )
}

export function ModelOptions({ exclude }) {
  return (
    <>
      <optgroup label="General images · RGB">
        <option value="rgb" disabled={exclude === 'rgb'}>
          Real-ESRGAN
        </option>
        <option value="quick" disabled={exclude === 'quick'}>
          QuickSRNet Small
        </option>
        <option value="srnet" disabled={exclude === 'srnet'}>
          SRNet
        </option>
        <option value="plus" disabled={exclude === 'plus'}>
          Real-ESRGAN x4+ · 34 MB · GPU recommended
        </option>
      </optgroup>
      <optgroup label="Sentinel-2 · RGB + NIR">
        <option value="sen2sr" disabled={exclude === 'sen2sr'}>
          SEN2SR Lite
        </option>
        <option value="opensr" disabled={exclude === 'opensr'}>
          OpenSR GAN · 34 MB · GPU recommended
        </option>
      </optgroup>
      <optgroup label="Baseline">
        <option value="bicubic" disabled={exclude === 'bicubic'}>
          Bicubic
        </option>
      </optgroup>
    </>
  )
}
