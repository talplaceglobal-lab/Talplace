async function delayLoading() {
  await new Promise((resolve) => setTimeout(resolve, 4000));
}


export default async function NewListingsPage() {
  await delayLoading();

  return (
    <div>
      <h1>New Listings</h1>
    </div>
  );
}