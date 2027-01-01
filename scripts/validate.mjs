import {readFile} from "node:fs/promises";
import SwaggerParser from "@apidevtools/swagger-parser";
const spec=JSON.parse(await readFile(new URL("../openapi.json",import.meta.url),"utf8"));
await SwaggerParser.validate(spec,{resolve:{file:false,http:false}});
console.log("OpenAPI 3.1 structure and local references validated with API Dev Tools Swagger Parser.");
