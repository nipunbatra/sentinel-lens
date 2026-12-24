import React from 'react'
import { CaretDown, Cpu } from '@phosphor-icons/react'

export const names = {
  rgb: 'Real-ESRGAN',
  quick: 'QuickSRNet Small',
  srnet: 'SRNet',
  sen2sr: 'SEN2SR Lite',
  bicubic: 'Bicubic',
}

export default function ModelPicker({ model, setModel, label = 'Super-resolution model' }) {
  return (
    <div className="model-pick">
      <Cpu size={21} />
      <b>{names[model]}</b>
      <span>{model === 'sen2sr' ? 'RGB + NIR' : 'RGB'}</span>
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
      {' '}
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
      </optgroup>
      <optgroup label="Sentinel-2 · RGB + NIR">
        <option value="sen2sr" disabled={exclude === 'sen2sr'}>
          SEN2SR Lite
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
