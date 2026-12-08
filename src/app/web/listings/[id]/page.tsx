import { ListingDetailScreen } from "@/clients/pages/listing-detail";
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ListingDetailScreen prefix="/web" id={id} />;
}
