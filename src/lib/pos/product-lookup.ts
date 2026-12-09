type ScannableProduct = {
  id: string;
  sku: string;
  slug: string;
  title: string;
};

function compact(value: string) {
  return value.replace(/[\s-]+/g, "").toLowerCase();
}

function withoutLeadingZeros(value: string) {
  return value.replace(/^0+/, "");
}

/**
 * Resolves a scanned barcode/SKU to a catalogue product.
 *
 * USB and Bluetooth barcode scanners behave like keyboards and send the raw
 * barcode followed by Enter. Products store that code in `sku`, so matching is
 * case-insensitive and ignores spaces/hyphens. Leading zeros are compared too
 * because some EAN/UPC scanners pad short internal codes.
 */
export function findProductByScanCode<T extends ScannableProduct>(
  products: readonly T[],
  rawCode: string,
): T | undefined {
  const code = rawCode.trim();
  if (!code) return undefined;

  const lower = code.toLowerCase();
  const packed = compact(code);
  const packedNoZeros = withoutLeadingZeros(packed);

  const exact = products.find(
    (product) =>
      product.sku.toLowerCase() === lower ||
      product.slug.toLowerCase() === lower ||
      product.id.toLowerCase() === lower ||
      product.title.toLowerCase() === lower,
  );
  if (exact) return exact;

  return products.find((product) => {
    const sku = compact(product.sku);
    return sku === packed || withoutLeadingZeros(sku) === packedNoZeros;
  });
}
