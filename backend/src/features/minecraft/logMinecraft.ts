import log, { LoggerItem } from "@fet/loggers/log"

export default function logMinecraft( ...items:LoggerItem[] ) {
  log(
    { value: `MINECRAFT`, style: {
      fg: [ 120, 255, 90 ],
      bg: [ 40, 90, 30 ],
      isBold: true,
    } },
    ...items,
  )
}
