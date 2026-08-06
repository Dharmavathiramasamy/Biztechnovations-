import AsyncStorage from "@react-native-async-storage/async-storage";

const ACTIVE_TRIP_KEY = "@svtlv5_active_trip";
const CLOSED_TRIPS_KEY = "@svtlv5_closed_trips";

const toIsoString = (value) => {
  if (!value) return new Date().toISOString();
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? new Date().toISOString() : date.toISOString();
};

export const createActiveTrip = ({
  sourceLocation,
  destinationLocation,
  departureTime,
  backendTripId = null,
  driverId = null,
  driverName = "",
  vehicleId = null,
  vehicleNumber = "",
}) => {
  const startedAt = new Date();
  const tripSeed = startedAt.getTime().toString().slice(-6);

  return {
    tripId: `TRIP #${tripSeed}`,
    sourceLocation,
    destinationLocation,
    departureTime: toIsoString(departureTime),
    startedAt: startedAt.toISOString(),
    backendTripId,
    driverId,
    driverName,
    vehicleId,
    vehicleNumber,
    status: "In Progress",
    processFlow: "loading",
    loadingStage: "reached",
    unloadingStage: "reached",
    loadingCompletedSteps: ["reached"],
    unloadingCompletedSteps: [],
  };
};

export const saveActiveTrip = async (trip) => {
  await AsyncStorage.setItem(ACTIVE_TRIP_KEY, JSON.stringify(trip));
};

export const loadClosedTrips = async () => {
  const raw = await AsyncStorage.getItem(CLOSED_TRIPS_KEY);
  if (!raw) return [];

  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    return [];
  }
};

export const saveClosedTrip = async (trip) => {
  const closedTrips = await loadClosedTrips();
  const nextTrips = [trip, ...closedTrips.filter((item) => item?.tripId !== trip?.tripId)];
  await AsyncStorage.setItem(CLOSED_TRIPS_KEY, JSON.stringify(nextTrips));
  return nextTrips;
};

export const closeActiveTrip = async (closureDetails = {}) => {
  const currentTrip = await loadActiveTrip();
  if (!currentTrip) return null;

  const closedTrip = {
    ...currentTrip,
    ...closureDetails,
    status: "Closed",
    closedAt: new Date().toISOString(),
  };

  await saveClosedTrip(closedTrip);
  await clearActiveTrip();
  return closedTrip;
};

export const loadActiveTrip = async () => {
  const raw = await AsyncStorage.getItem(ACTIVE_TRIP_KEY);
  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw);
    return parsed?.status === "Closed" ? null : parsed;
  } catch (error) {
    return null;
  }
};

export const clearActiveTrip = async () => {
  await AsyncStorage.removeItem(ACTIVE_TRIP_KEY);
};
