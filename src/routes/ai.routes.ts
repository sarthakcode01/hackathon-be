import express, { Router, type NextFunction, type Request, type Response } from "express"
import Tesseract from "tesseract.js";
import { GoogleGenerativeAI } from "@google/generative-ai";
import dontenv from "dotenv"
import { AutoFillFormRequestSchema } from "../schemas/autfill.schema.js";
import multer from "multer";
const upload = multer({ dest: 'uploads/',limits:{fileSize:50*1024*1024} });
dontenv.config()

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);
const router: Router = express.Router()

// const validateAutoFillRequest = (req: any, res: any, next: NextFunction) => {
//     try {
//         const validation = AutoFillFormRequestSchema.safeParse({
//             body: req.body,
//             file: req?.file,
//         });

//         if (!validation.success) {
//             const errors = validation.error.flatten();
//             return res.status(400).json({
//                 error: "Validation failed",
//                 details: errors,
//             });
//         }


//         req.validatedBody = validation.data.body;
//         req.validatedFile = validation.data.file;

//         next();
//     } catch (error) {
//         res.status(400).json({ error: "Invalid request format" });
//     }
// };

router.post("/autofill", upload.single("file"), async (req, res) => {
    try {
        if (!req.file) {
        return res.status(400).json({ 
            success: false,
            error: 'No file uploaded' 
        });
    }

    const image = req.file.path;
    
    let formFields;
    try {
        formFields = JSON.parse(req.body.formFields);
    } catch (parseError) {
        return res.status(400).json({ 
            success: false,
            error: 'Invalid formFields format' 
        });
    }

    const { data: { text } } = await Tesseract.recognize(image, "eng");

    const prompt = `
        Extract and fill these fields: ${JSON.stringify(formFields)}
        from the following text: """${text}"""
        Return ONLY valid JSON without any markdown formatting or backticks.
    `;

    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash"});
    const result = await model.generateContent(prompt);
    let jsonText = result.response.text();
    
    jsonText = jsonText.replace(/```json\n?/gi, '').replace(/```\n?/gi, '').trim();

    const autofilledData = JSON.parse(jsonText);
    
    res.status(200).json({ 
        success: true,
        autofilled: autofilledData 
    });

} catch (error:any) {
    console.error('Error processing request:', error);
    res.status(500).json({
        success: false,
        error: error.message || 'Internal server error',
        msg: "Failed to process the image"
    })

}})


export default router