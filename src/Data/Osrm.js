export const getRoute = async (
  startLat,
  startLng,
  endLat,
  endLng
) => {
  try {
    const response = await fetch(
      `https://router.project-osrm.org/route/v1/driving/${startLng},${startLat};${endLng},${endLat}?overview=full&geometries=geojson`
    );

    const data = await response.json();

    if (
      !data.routes ||
      data.routes.length === 0
    ) {
      return null;
    }

    return data.routes[0];
  } catch (error) {
    console.log(error);
    return null;
  }
};