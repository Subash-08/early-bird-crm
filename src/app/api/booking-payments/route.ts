import { actor } from "@/server/auth";
import { bookingPaymentRegister } from "@/server/booking-payments";
export const dynamic = "force-dynamic";
export async function GET(request: Request) {
 const headers = {"Cache-Control":"private, no-store"};
 try {return Response.json(await bookingPaymentRegister(await actor(request.headers),new URL(request.url).searchParams),{headers});}
 catch(error) {
 const text=error instanceof Error?error.message:"";
 const status=Number(text.match(/^(400|401|403):/)?.[1])||503;
 return Response.json({error:status===503?"Could not load payments. Try again.":text.replace(/^\d+:\s*/,"")},{status,headers});
 }
}
