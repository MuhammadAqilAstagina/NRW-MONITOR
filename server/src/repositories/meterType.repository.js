import BaseRepository from "./base.repository.js";

class MeterTypeRepository extends BaseRepository {
  constructor() {
    super("meterType");
  }
}

export default new MeterTypeRepository();
