import BaseRepository from "./base.repository.js";

class NodeTypeRepository extends BaseRepository {
  constructor() {
    super("nodeType");
  }
}

export default new NodeTypeRepository();
