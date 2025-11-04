import { z } from "zod";

const FormFieldsSchema = z.array(z.string()).min(1, "At least one field is required");

const AutoFillRequestSchema = z.object({
  formFields: z
    .string()
    .or(z.array(z.string()))
    .transform((val) => {
      if (typeof val === "string") {
        return JSON.parse(val);
      }
      return val;
    })
    .pipe(FormFieldsSchema),
});


const ImageFileSchema = z.object({
  filename: z.string(),
  path: z.string(),
  mimetype: z.enum(["image/jpeg", "image/png", "image/webp", "image/jpg"]),
  size: z.number().max(5 * 1024 * 1024, "File size must be less than 5MB"),
});



export const AutoFillFormRequestSchema  = z.object({
  body: AutoFillRequestSchema,
  file: ImageFileSchema.refine(
    (file) => file !== undefined,
    { message: "Image file is required" }
  ),
});
