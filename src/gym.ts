import { useOutletContext } from 'react-router-dom'
import type { Gym } from './types.ts'

export function useGym() {
  return useOutletContext<{ gym: Gym }>().gym
}
