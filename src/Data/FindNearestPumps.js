import { getDistance } from "geolib";

export const findNearestPump = (
  userLat,
  userLng,
  pumps
) => {
  let nearestPump = null;
  let minDistance = Infinity;

  pumps.forEach(pump => {
    const distance = getDistance(
      {
        latitude: userLat,
        longitude: userLng,
      },
      {
        latitude: pump.latitude,
        longitude: pump.longitude,
      }
    );

    if (distance < minDistance) {
      minDistance = distance;
      nearestPump = {
        ...pump,
        distance,
      };
    }
  });

  return nearestPump;
};