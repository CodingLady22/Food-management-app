import { useState, type ChangeEvent, type FormEvent } from "react";
import { useCreateItem, useUpdateItem } from "../hooks/useItemsApi";
import { describeError, fromZod, type FieldErrors } from "../lib/formErrors";
import { itemFormSchema, UNIT_SUGGESTIONS, type ItemFormValues } from "../schemas/items";
import type { ItemDto } from "../types/api";
import { Button } from "./Button";
import { FormError } from "./FormError";
import { Input } from "./Input";
import { OrDivider } from "./OrDivider";
import { useToast } from "./Toast";

const emptyValues: ItemFormValues = { name: "", quantity: "", unit: "", purchaseDate: "", expiry: "", noExpiry: false };

const fromItem = (item: ItemDto): ItemFormValues => ({
  name: item.name,
  quantity: String(item.quantity),
  unit: item.unit,
  purchaseDate: item.purchaseDate ?? "",
  expiry: item.expiry ?? "",
  noExpiry: item.expiry === null,
});

type ItemFormProps = { editing: ItemDto | null; onCancelEdit: () => void; onSaved: () => void };

// Add and edit share one form. The parent keys it by item id, so switching item remounts it with fresh values.
export const ItemForm = ({ editing, onCancelEdit, onSaved }: ItemFormProps): JSX.Element => {
  const create = useCreateItem();
  const update = useUpdateItem();
  const toast = useToast();
  const [values, setValues] = useState<ItemFormValues>(editing ? fromItem(editing) : emptyValues);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const pending = create.isPending || update.isPending;

  const set = (field: "name" | "quantity" | "unit" | "purchaseDate" | "expiry") => (e: ChangeEvent<HTMLInputElement>) =>
    setValues((v) => ({ ...v, [field]: e.target.value }));

  const onSubmit = (e: FormEvent): void => {
    e.preventDefault();
    setFormError(null);
    const parsed = itemFormSchema.safeParse(values);
    if (!parsed.success) {
      setErrors(fromZod(parsed.error));
      return;
    }
    setErrors({});
    const handlers = {
      onSuccess: () => {
        toast.show("success", editing ? "Item updated" : "Item added to your pantry");
        if (!editing) setValues(emptyValues); // an edit form is unmounted by onSaved; resetting it would flash it empty
        onSaved();
      },
      onError: (err: Error) => {
        const { fields, message } = describeError(err);
        setErrors(fields);
        setFormError(message);
      },
    };
    if (editing) update.mutate({ id: editing.id, input: parsed.data }, handlers);
    else create.mutate(parsed.data, handlers);
  };

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-3">
      <FormError message={formError} />
      <Input label="Item name" value={values.name} onChange={set("name")} error={errors.name} placeholder="e.g. Greek yogurt" />
      <div className="grid grid-cols-2 gap-3">
        <Input label="Quantity" type="number" inputMode="decimal" min="0" step="any" value={values.quantity} onChange={set("quantity")} error={errors.quantity} />
        <Input label="Unit (optional)" list="unit-suggestions" value={values.unit} onChange={set("unit")} error={errors.unit} placeholder="pcs, kg…" />
        <datalist id="unit-suggestions">
          {UNIT_SUGGESTIONS.map((unit) => (
            <option key={unit} value={unit} />
          ))}
        </datalist>
      </div>
      <Input label="Purchase date (optional)" type="date" value={values.purchaseDate} onChange={set("purchaseDate")} error={errors.purchaseDate} />
      <div>
        <Input
          label="Expiry date"
          type="date"
          value={values.noExpiry ? "" : values.expiry}
          onChange={set("expiry")}
          disabled={values.noExpiry}
          error={errors.expiry}
        />
        <label className="mt-2 flex items-center gap-2 text-sm text-text-secondary">
          <input
            type="checkbox"
            checked={values.noExpiry}
            onChange={(e) => setValues((v) => ({ ...v, noExpiry: e.target.checked, expiry: e.target.checked ? "" : v.expiry }))}
            className="h-4 w-4 accent-accent"
          />
          No expiry date
        </label>
      </div>
      <Button type="submit" fullWidth disabled={pending}>
        {editing ? (pending ? "Saving…" : "Save changes") : pending ? "Adding…" : "Add to Inventory"}
      </Button>
      {editing ? (
        <Button variant="secondary" fullWidth onClick={onCancelEdit} disabled={pending}>
          Cancel
        </Button>
      ) : (
        <>
          <OrDivider />
          <Button variant="secondary" fullWidth disabled aria-describedby="snap-hint">
            📷 Snap to Add
          </Button>
          <p id="snap-hint" className="-mt-1 text-center text-xs text-text-muted">
            Coming soon
          </p>
        </>
      )}
    </form>
  );
};
