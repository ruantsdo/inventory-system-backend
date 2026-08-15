import { GeoRepository } from "./geo.repository";

export const GeoService = {
  async getAllCities() {
    return GeoRepository.findAllCities();
  },

  async getCitiesByState(state: string) {
    return GeoRepository.findCitiesByState(state);
  },

  async getAllStates() {
    return GeoRepository.findAllStates();
  },

  async getAllCitiesWithActiveFacilities() {
    return GeoRepository.findAllCitiesWithActiveFacilities();
  },

  async findAuthorizedCitiesIDs(callerId: string) {
    return GeoRepository.findAuthorizedCities(callerId);
  },

  async getCitiesWithActiveFacilities(validCitiesIds: string[]) {
    return GeoRepository.findCitiesWithActiveFacilities(validCitiesIds);
  },
};
