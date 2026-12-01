export function RecordTitle({ reference, name }: { reference: string; name?: string }) {
  return <span className="record-title">
    <span>{reference}</span>
    {name && <span className="record-title-name" title={name}>{name}</span>}
  </span>;
}
