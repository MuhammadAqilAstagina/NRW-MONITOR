import BaseRepository from "./base.repository.ts";

class MeterTypeRepository extends BaseRepository<"meterType"> {
  constructor() {
    super("meterType");
  }
}

export default new MeterTypeRepository();
