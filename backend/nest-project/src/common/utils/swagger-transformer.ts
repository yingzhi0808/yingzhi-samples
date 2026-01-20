import { getSchemaPath } from "@nestjs/swagger";
import type {
	OpenAPIObject,
	OperationObject,
	ResponseObject,
	ResponsesObject,
} from "@nestjs/swagger/dist/interfaces/open-api-spec.interface";
import { BusinessSuccessResponseDto } from "@/common/dto/business-success-response.dto";

function isResponseObject(
	response: ResponsesObject["string"],
): response is ResponseObject {
	return response != null && !("$ref" in response);
}

/**
 * 遍历 OpenAPI 文档对象，并包装所有成功的 JSON 响应
 *
 * @param document - 原始的 OpenAPI 文档对象
 * @returns 修改后的 OpenAPI 文档对象
 */
export function transformSuccessResponses(document: OpenAPIObject) {
	const paths = document.paths;

	for (const path in paths) {
		const operations = paths[path];
		Object.values(operations).forEach((operation) => {
			if ("responses" in operation) {
				const responses = (operation as OperationObject).responses;

				Object.entries(responses)
					.filter(
						([statusCode, response]) =>
							(statusCode === "200" || statusCode === "201") &&
							isResponseObject(response),
					)
					.forEach(([_, _response]) => {
						const response = _response as ResponseObject;
						response.description = "请求成功";

						if (!response.content) {
							response.content = { "application/json": {} };
						}

						const jsonContent = response.content["application/json"];
						if (jsonContent.schema) {
							const originalSchema = jsonContent.schema;
							if (
								!(
									!("$ref" in originalSchema) &&
									originalSchema.allOf &&
									originalSchema.allOf.some(
										(s) =>
											"$ref" in s &&
											s.$ref.includes(BusinessSuccessResponseDto.name),
									)
								)
							) {
								jsonContent.schema = {
									allOf: [
										{ $ref: getSchemaPath(BusinessSuccessResponseDto) },
										{
											properties: {
												data: originalSchema,
											},
											required: ["data"],
										},
									],
								};
							}
						} else {
							jsonContent.schema = {
								allOf: [
									{ $ref: getSchemaPath(BusinessSuccessResponseDto) },
									{
										properties: {
											data: { type: "null", example: null },
										},
										required: ["data"],
									},
								],
							};
						}
					});
			}
		});
	}

	return document;
}
