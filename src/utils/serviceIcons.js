import {
  Disc,
  Truck,
  BatteryCharging,
  Key,
  Fuel,
  Wrench,
  AlertTriangle,
  MoreHorizontal,
} from 'lucide-react'

// Database "icon" value → icon component
const SERVICE_ICONS = {
  disc: Disc,
  truck: Truck,
  battery: BatteryCharging,
  key: Key,
  fuel: Fuel,
  wrench: Wrench,
  alert: AlertTriangle,
  more: MoreHorizontal,
}

// Returns the icon for a service (Wrench if unknown)
export function getServiceIcon(iconName) {
  return SERVICE_ICONS[iconName] || Wrench
}