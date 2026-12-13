// Live tracking rules. Change them only here.

// The customer sees the mechanic moving only in these job statuses (stops at "arrived")
export const TRACKING_STATUSES = ['accepted', 'en_route']

// Free ETA estimate (no routing service yet):
export const CITY_SPEED_KMH = 25 // average city driving speed
export const ROAD_FACTOR = 1.3   // real roads are ~30% longer than a straight line