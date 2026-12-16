// audit_logs.id is BIGINT; make it JSON serialisable.
BigInt.prototype.toJSON = function () { return this.toString(); };
