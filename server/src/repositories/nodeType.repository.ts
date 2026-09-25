import BaseRepository from "./base.repository.ts";

class NodeTypeRepository extends BaseRepository<"nodeType"> {
  constructor() {
    super("nodeType");
  }
}

export default new NodeTypeRepository();
