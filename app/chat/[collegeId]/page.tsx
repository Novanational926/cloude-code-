import StudentChat from "./student-chat";
export default async function ChatPage({params}:{params:Promise<{collegeId:string}>}) { const {collegeId}=await params; return <StudentChat collegeId={collegeId}/>; }
