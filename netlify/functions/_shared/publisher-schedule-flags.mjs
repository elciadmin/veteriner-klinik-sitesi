// Configure both runtime values only in the Netlify production Functions
// context. The second literal makes an omitted deploy-context variable safe.
export const schedulingEnabled=(env=process.env)=>(env.CONTEXT||env.ELCI_SCHEDULE_CONTEXT)==="production"&&env.ELCI_SCHEDULED_PUBLISH_ENABLED==="true"&&env.ELCI_PUBLISHER_VERIFIED_JOURNAL==="postgres-v3"&&Boolean(env.ELCI_PUBLISHER_DATABASE_URL);

