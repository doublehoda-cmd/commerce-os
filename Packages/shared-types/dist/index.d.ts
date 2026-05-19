import { z } from 'zod';
export declare const CreateProductDTOSchema: z.ZodObject<{
    name: z.ZodString;
    description: z.ZodOptional<z.ZodString>;
    base_price: z.ZodNumber;
    pricing_type: z.ZodEnum<["FIXED", "WEIGHT", "DIMENSION"]>;
    weight_g: z.ZodOptional<z.ZodNumber>;
    area_cm2: z.ZodOptional<z.ZodNumber>;
    images: z.ZodArray<z.ZodString, "many">;
}, "strip", z.ZodTypeAny, {
    name: string;
    base_price: number;
    pricing_type: "FIXED" | "WEIGHT" | "DIMENSION";
    images: string[];
    description?: string | undefined;
    weight_g?: number | undefined;
    area_cm2?: number | undefined;
}, {
    name: string;
    base_price: number;
    pricing_type: "FIXED" | "WEIGHT" | "DIMENSION";
    images: string[];
    description?: string | undefined;
    weight_g?: number | undefined;
    area_cm2?: number | undefined;
}>;
export type CreateProductDTO = z.infer<typeof CreateProductDTOSchema>;
export declare const CalculatePriceDTOSchema: z.ZodObject<{
    product_id: z.ZodString;
    weight_g: z.ZodOptional<z.ZodNumber>;
    area_cm2: z.ZodOptional<z.ZodNumber>;
    quantity: z.ZodDefault<z.ZodNumber>;
}, "strip", z.ZodTypeAny, {
    product_id: string;
    quantity: number;
    weight_g?: number | undefined;
    area_cm2?: number | undefined;
}, {
    product_id: string;
    weight_g?: number | undefined;
    area_cm2?: number | undefined;
    quantity?: number | undefined;
}>;
export type CalculatePriceDTO = z.infer<typeof CalculatePriceDTOSchema>;
export declare const CheckoutItemSchema: z.ZodObject<{
    product_id: z.ZodString;
    quantity: z.ZodNumber;
    weight_g: z.ZodOptional<z.ZodNumber>;
    area_cm2: z.ZodOptional<z.ZodNumber>;
}, "strip", z.ZodTypeAny, {
    product_id: string;
    quantity: number;
    weight_g?: number | undefined;
    area_cm2?: number | undefined;
}, {
    product_id: string;
    quantity: number;
    weight_g?: number | undefined;
    area_cm2?: number | undefined;
}>;
export type CheckoutItem = z.infer<typeof CheckoutItemSchema>;
export declare const CreateCheckoutDTOSchema: z.ZodObject<{
    items: z.ZodArray<z.ZodObject<{
        product_id: z.ZodString;
        quantity: z.ZodNumber;
        weight_g: z.ZodOptional<z.ZodNumber>;
        area_cm2: z.ZodOptional<z.ZodNumber>;
    }, "strip", z.ZodTypeAny, {
        product_id: string;
        quantity: number;
        weight_g?: number | undefined;
        area_cm2?: number | undefined;
    }, {
        product_id: string;
        quantity: number;
        weight_g?: number | undefined;
        area_cm2?: number | undefined;
    }>, "many">;
    shipping_address: z.ZodObject<{
        governorate: z.ZodString;
        city: z.ZodString;
        street: z.ZodString;
        phone: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        governorate: string;
        city: string;
        street: string;
        phone: string;
    }, {
        governorate: string;
        city: string;
        street: string;
        phone: string;
    }>;
}, "strip", z.ZodTypeAny, {
    items: {
        product_id: string;
        quantity: number;
        weight_g?: number | undefined;
        area_cm2?: number | undefined;
    }[];
    shipping_address: {
        governorate: string;
        city: string;
        street: string;
        phone: string;
    };
}, {
    items: {
        product_id: string;
        quantity: number;
        weight_g?: number | undefined;
        area_cm2?: number | undefined;
    }[];
    shipping_address: {
        governorate: string;
        city: string;
        street: string;
        phone: string;
    };
}>;
export type CreateCheckoutDTO = z.infer<typeof CreateCheckoutDTOSchema>;
export declare const CreateRouteTripDTOSchema: z.ZodObject<{
    line_id: z.ZodString;
    driver_id: z.ZodString;
    max_capacity_kg: z.ZodDefault<z.ZodNumber>;
    dispatch_date: z.ZodString;
}, "strip", z.ZodTypeAny, {
    line_id: string;
    driver_id: string;
    max_capacity_kg: number;
    dispatch_date: string;
}, {
    line_id: string;
    driver_id: string;
    dispatch_date: string;
    max_capacity_kg?: number | undefined;
}>;
export type CreateRouteTripDTO = z.infer<typeof CreateRouteTripDTOSchema>;
export declare const BatchAssignShipmentsDTOSchema: z.ZodObject<{
    trip_id: z.ZodString;
    shipment_ids: z.ZodArray<z.ZodString, "many">;
}, "strip", z.ZodTypeAny, {
    trip_id: string;
    shipment_ids: string[];
}, {
    trip_id: string;
    shipment_ids: string[];
}>;
export type BatchAssignShipmentsDTO = z.infer<typeof BatchAssignShipmentsDTOSchema>;
export declare const VerifyHandoverDTOSchema: z.ZodObject<{
    shipment_id: z.ZodString;
    qr_token: z.ZodString;
    next_status: z.ZodEnum<["HUB_COLLECTED", "HUB_ARRIVED", "DELIVERED"]>;
    target_hub_id: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    shipment_id: string;
    qr_token: string;
    next_status: "HUB_COLLECTED" | "HUB_ARRIVED" | "DELIVERED";
    target_hub_id?: string | undefined;
}, {
    shipment_id: string;
    qr_token: string;
    next_status: "HUB_COLLECTED" | "HUB_ARRIVED" | "DELIVERED";
    target_hub_id?: string | undefined;
}>;
export type VerifyHandoverDTO = z.infer<typeof VerifyHandoverDTOSchema>;
