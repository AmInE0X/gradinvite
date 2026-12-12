export default defineEventHandler((event) => {
  const { email } = requireAdmin(event)
  return { email }
})
