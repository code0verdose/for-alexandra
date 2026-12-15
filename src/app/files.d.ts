declare module '*.module.css' {
  const styles: Record<string, string>
  export default styles
}
declare module '*.webp' {
  const url: string
  export default url
}
declare module '*.bin' {
  const data: Uint8Array
  export default data
}
declare module '*.css'
