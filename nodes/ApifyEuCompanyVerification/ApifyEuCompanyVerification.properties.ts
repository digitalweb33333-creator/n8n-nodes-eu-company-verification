import { IExecuteFunctions, INodeProperties } from 'n8n-workflow';

// Helper functions for parameter extraction
function getFixedCollectionParam(
	context: IExecuteFunctions,
	paramName: string,
	itemIndex: number,
	optionName: string,
	transformType: 'passthrough' | 'mapValues',
): Record<string, any> {
	const param = context.getNodeParameter(paramName, itemIndex, {}) as { [key: string]: any[] };
	if (!param?.[optionName]?.length) return {};

	let result = param[optionName];
	if (transformType === 'mapValues') {
		result = result.map((item: any) => item.value);
	}
	return { [paramName]: result };
}

function getJsonParam(context: IExecuteFunctions, paramName: string, itemIndex: number): Record<string, any> {
	try {
		const rawValue = context.getNodeParameter(paramName, itemIndex);
		if (typeof rawValue === 'string' && rawValue.trim() === '') {
			return {};
		}
		return { [paramName]: typeof rawValue === 'string' ? JSON.parse(rawValue) : rawValue };
	} catch (error) {
		throw new Error(`Invalid JSON in parameter "${paramName}": ${(error as Error).message}`);
	}
}

function getOptionalParam(context: IExecuteFunctions, paramName: string, itemIndex: number): Record<string, any> {
	const value = context.getNodeParameter(paramName, itemIndex);
	return value !== undefined && value !== null && value !== '' ? { [paramName]: value } : {};
}

export function buildActorInput(
	context: IExecuteFunctions,
	itemIndex: number,
	defaultInput: Record<string, any>,
): Record<string, any> {
	return {
		...defaultInput,
		// VAT number / SIREN / company name (query)
		query: context.getNodeParameter('query', itemIndex),
		// Multiple queries (optional) (queries)
		...getFixedCollectionParam(context, 'queries', itemIndex, 'values', 'mapValues'),
		// Country code (optional) (country_code)
		...getOptionalParam(context, 'country_code', itemIndex),
		// Max results (cost cap) (max_items)
		max_items: context.getNodeParameter('max_items', itemIndex),
	};
}

const authenticationProperties: INodeProperties[] = [
	{
		displayName: 'Authentication',
		name: 'authentication',
		type: 'options',
		options: [
			{
				name: 'API Key',
				value: 'apifyApi',
			},
			{
				name: 'OAuth2',
				value: 'apifyOAuth2Api',
			},
		],
		default: 'apifyApi',
		description: 'Choose which authentication method to use',
	},
];

export const actorProperties: INodeProperties[] = [
  {
    "displayName": "VAT number / SIREN / company name",
    "name": "query",
    "description": "Intra-EU VAT number (e.g. FR22424761419, IE6388047V), a French SIREN/SIRET (9/14 digits), or a company name (FR name search via INSEE).",
    "required": true,
    "default": "IE6388047V",
    "type": "string"
  },
  {
    "displayName": "Multiple queries (optional)",
    "name": "queries",
    "description": "Optional list of VAT numbers / SIRENs / names to verify in one run (overrides 'query').",
    "required": false,
    "default": {},
    "type": "fixedCollection",
    "typeOptions": {
      "multipleValues": true
    },
    "options": [
      {
        "name": "values",
        "displayName": "Values",
        "values": [
          {
            "displayName": "Value",
            "name": "value",
            "type": "string",
            "default": ""
          }
        ]
      }
    ]
  },
  {
    "displayName": "Country code (optional)",
    "name": "country_code",
    "description": "2-letter EU code (use EL for Greece) for when the VAT number is given WITHOUT its country prefix. Empty = inferred from the query.",
    "required": false,
    "default": "",
    "type": "string"
  },
  {
    "displayName": "Max results (cost cap)",
    "name": "max_items",
    "description": "Maximum records returned/charged per run (a name search may return several).",
    "required": false,
    "default": 20,
    "type": "number",
    "typeOptions": {
      "minValue": 1,
      "maxValue": 500
    }
  }
];

export const properties: INodeProperties[] = [...actorProperties, ...authenticationProperties];