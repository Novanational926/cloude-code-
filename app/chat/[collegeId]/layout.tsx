import type { Metadata } from "next";

export async function generateMetadata({params}:{params:Promise<{collegeId:string}>}):Promise<Metadata>{return {title:"College Academic Assistant",description:"Official college academic chatbot"}};
