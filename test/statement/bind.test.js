/* eslint-env node, mocha */
/* global BigInt */
const assert = require('assert');
const odbc   = require('../../lib/odbc');

describe('.bind(parameters, [calback])...', () => {
  let connection = null;

  beforeEach(async () => {
    connection = await odbc.connect(`${process.env.CONNECTION_STRING}`);
  });

  afterEach(async () => {
    await connection.close();
    connection = null;
  });

  it('...should throw a TypeError if function signature doesn\'t match accepted signatures.', async () => {
    const statement = await connection.createStatement();

    const BIND_TYPE_ERROR = {
      name: 'TypeError',
      message: '[node-odbc]: Incorrect function signature for call to statement.bind({array}, {function}[optional]).',
    };
    const DUMMY_CALLBACK = () => {};
    const PREPARE_SQL = `INSERT INTO ${process.env.DB_SCHEMA}.${process.env.DB_TABLE} VALUES(?, ?, ?)`;

    assert.throws(() => {
      statement.bind();
    }, BIND_TYPE_ERROR);
    assert.throws(() => {
      statement.bind(DUMMY_CALLBACK);
    }, BIND_TYPE_ERROR);
    assert.throws(() => {
      statement.bind(PREPARE_SQL);
    }, BIND_TYPE_ERROR);
    assert.throws(() => {
      statement.bind(PREPARE_SQL, DUMMY_CALLBACK);
    }, BIND_TYPE_ERROR);
    assert.throws(() => {
      statement.bind(1);
    }, BIND_TYPE_ERROR);
    assert.throws(() => {
      statement.bind(1, DUMMY_CALLBACK);
    }, BIND_TYPE_ERROR);
    assert.throws(() => {
      statement.bind(null);
    }, BIND_TYPE_ERROR);
    assert.throws(() => {
      statement.bind(null, DUMMY_CALLBACK);
    }, BIND_TYPE_ERROR);
    assert.throws(() => {
      statement.bind(undefined);
    }, BIND_TYPE_ERROR);
    assert.throws(() => {
      statement.bind(undefined, DUMMY_CALLBACK);
    }, BIND_TYPE_ERROR);
    assert.throws(() => {
      statement.bind({});
    }, BIND_TYPE_ERROR);
    assert.throws(() => {
      statement.bind({}, DUMMY_CALLBACK);
    }, BIND_TYPE_ERROR);

    // await connection.close();
  });
  describe('...with callbacks...', () => {
    it('...should bind if a valid SQL string has been prepared.', (done) => {
      connection.createStatement((error1, statement) => {
        assert.deepEqual(error1, null);
        assert.notDeepEqual(statement, null);
        statement.prepare(`INSERT INTO ${process.env.DB_SCHEMA}.${process.env.DB_TABLE} VALUES(?, ?, ?)`, (error2) => {
          assert.deepEqual(error2, null);
          statement.bind([1, 'bound1', 10], (error3) => {
            assert.deepEqual(error3, null);
            done();
          });
        });
      });
    });
    it('...should bind even if an parameter types are invalid for the prepared SQL statement', (done) => {
      connection.createStatement((error1, statement) => {
        assert.deepEqual(error1, null);
        assert.notDeepEqual(statement, null);
        statement.prepare(`INSERT INTO ${process.env.DB_SCHEMA}.${process.env.DB_TABLE} VALUES(?, ?, ?)`, (error2) => {
          assert.deepEqual(error2, null);
          statement.bind(['ID', 1, 'AGE'], (error3) => {
            assert.deepEqual(error3, null);
            done();
          });
        });
      });
    });
    it('...should not bind if there is an incorrect number of parameters for the prepared SQL statement', (done) => {
      connection.createStatement((error1, statement) => {
        assert.deepEqual(error1, null);
        assert.notDeepEqual(statement, null);
        statement.prepare(`INSERT INTO ${process.env.DB_SCHEMA}.${process.env.DB_TABLE} VALUES(?, ?, ?)`, (error2) => {
          assert.deepEqual(error2, null);
          statement.bind([1, 'bound'], (error3) => { // only 2 parameters, while statement expects 3.
            assert.notDeepEqual(error3, null);
            assert.deepEqual(error3 instanceof Error, true);
            done();
          });
        });
      });
    });
    it('...should not bind if statement.prepare({string}, {function}[optional]) has not yet been called (> 0 parameters).', (done) => {
      connection.createStatement((error1, statement) => {
        assert.deepEqual(error1, null);
        assert.notDeepEqual(statement, null);
        statement.bind([1, 'bound', 10], (error3) => {
          assert.notDeepEqual(error3, null);
          assert.deepEqual(error3 instanceof Error, true);
          done();
        });
      });
    });
    it('...should not bind if statement.prepare({string}, {function}[optional]) has not yet been called (0 parameters).', (done) => {
      connection.createStatement((error1, statement) => {
        assert.deepEqual(error1, null);
        assert.notDeepEqual(statement, null);
        statement.bind([], (error2) => {
          assert.notDeepEqual(error2, null);
          assert.deepEqual(error2 instanceof Error, true);
          done();
        });
      });
    });
    it('...should bind a 2D array of parameter sets if a valid SQL string has been prepared.', (done) => {
      connection.createStatement((error1, statement) => {
        assert.deepEqual(error1, null);
        assert.notDeepEqual(statement, null);
        statement.prepare(`INSERT INTO ${process.env.DB_SCHEMA}.${process.env.DB_TABLE} VALUES(?, ?, ?)`, (error2) => {
          assert.deepEqual(error2, null);
          statement.bind([[1, 'bound1', 10], [2, 'bound2', 20]], (error3) => {
            assert.deepEqual(error3, null);
            done();
          });
        });
      });
    });
    it('...should not bind a 2D array if any parameter set has an incorrect number of parameters.', (done) => {
      connection.createStatement((error1, statement) => {
        assert.deepEqual(error1, null);
        assert.notDeepEqual(statement, null);
        statement.prepare(`INSERT INTO ${process.env.DB_SCHEMA}.${process.env.DB_TABLE} VALUES(?, ?, ?)`, (error2) => {
          assert.deepEqual(error2, null);
          statement.bind([[1, 'bound1', 10], [2, 'bound2']], (error3) => {
            assert.notDeepEqual(error3, null);
            assert.deepEqual(error3 instanceof Error, true);
            done();
          });
        });
      });
    });
    it('...should not bind a 2D array if any element is not an array.', (done) => {
      connection.createStatement((error1, statement) => {
        assert.deepEqual(error1, null);
        assert.notDeepEqual(statement, null);
        statement.prepare(`INSERT INTO ${process.env.DB_SCHEMA}.${process.env.DB_TABLE} VALUES(?, ?, ?)`, (error2) => {
          assert.deepEqual(error2, null);
          statement.bind([[1, 'bound1', 10], 'not-an-array'], (error3) => {
            assert.notDeepEqual(error3, null);
            assert.deepEqual(error3 instanceof Error, true);
            done();
          });
        });
      });
    });
  }); // '...with callbacks...'
  describe('...with promises...', () => {
    it('...should bind if a valid SQL string has been prepared.', async () => {
      await assert.doesNotReject(async () => {
        const statement = await connection.createStatement();
        assert.notDeepEqual(statement, null);
        await statement.prepare(`INSERT INTO ${process.env.DB_SCHEMA}.${process.env.DB_TABLE} VALUES(?, ?, ?)`);
        await statement.bind([1, 'bound1', 10]);
      });
    });
    it('...should bind even if parameter types are invalid for the prepared SQL statement', async () => {
      await assert.doesNotReject(async () => {
        const statement = await connection.createStatement();
        assert.notDeepEqual(statement, null);
        await statement.prepare(`INSERT INTO ${process.env.DB_SCHEMA}.${process.env.DB_TABLE} VALUES(?, ?, ?)`);
        await statement.bind(['ID', 1, 'AGE']);
      });
    });
    it('...should not bind if there is an incorrect number of parameters for the prepared SQL statement', async () => {
      const statement = await connection.createStatement();
      assert.notDeepEqual(statement, null);
      await statement.prepare(`INSERT INTO ${process.env.DB_SCHEMA}.${process.env.DB_TABLE} VALUES(?, ?, ?)`);
      await assert.rejects(async () => {
        await statement.bind([1, 'bound']);
      });
    });
    it('...should not bind if statement.prepare({string}, {function}[optional]) has not yet been called (> 0 parameters).', async () => {
      const statement = await connection.createStatement();
      assert.notDeepEqual(statement, null);
      await assert.rejects(async () => {
        await statement.bind([1, 'bound', 10]);
      });
    });
    it('...should not bind if statement.prepare({string}, {function}[optional]) has not yet been called (0 parameters).', async () => {
      const statement = await connection.createStatement();
      assert.notDeepEqual(statement, null);
      await assert.rejects(async () => {
        await statement.bind([]);
      });
    });
    it('...should bind a 2D array of parameter sets if a valid SQL string has been prepared.', async () => {
      await assert.doesNotReject(async () => {
        const statement = await connection.createStatement();
        assert.notDeepEqual(statement, null);
        await statement.prepare(`INSERT INTO ${process.env.DB_SCHEMA}.${process.env.DB_TABLE} VALUES(?, ?, ?)`);
        await statement.bind([[1, 'bound1', 10], [2, 'bound2', 20]]);
      });
    });
    it('...should not bind a 2D array if any parameter set has an incorrect number of parameters.', async () => {
      const statement = await connection.createStatement();
      assert.notDeepEqual(statement, null);
      await statement.prepare(`INSERT INTO ${process.env.DB_SCHEMA}.${process.env.DB_TABLE} VALUES(?, ?, ?)`);
      await assert.rejects(async () => {
        await statement.bind([[1, 'bound1', 10], [2, 'bound2']]);
      });
    });
    it('...should not bind a 2D array if any element is not an array.', async () => {
      const statement = await connection.createStatement();
      assert.notDeepEqual(statement, null);
      await statement.prepare(`INSERT INTO ${process.env.DB_SCHEMA}.${process.env.DB_TABLE} VALUES(?, ?, ?)`);
      await assert.rejects(async () => {
        await statement.bind([[1, 'bound1', 10], 'not-an-array']);
      });
    });
    it('...should not bind a 2D array if a column mixes Buffer and non-binary values.', async () => {
      const statement = await connection.createStatement();
      assert.notDeepEqual(statement, null);
      await statement.prepare(`INSERT INTO ${process.env.DB_SCHEMA}.${process.env.DB_TABLE} VALUES(?, ?, ?)`);
      await assert.rejects(async () => {
        await statement.bind([[1, Buffer.from('abc'), 10], [2, 'text', 20]]);
      });
    });
    it('...should not bind a 2D array to a statement with 0 parameters.', async () => {
      const statement = await connection.createStatement();
      assert.notDeepEqual(statement, null);
      await statement.prepare(`SELECT * FROM ${process.env.DB_SCHEMA}.${process.env.DB_TABLE}`);
      await assert.rejects(async () => {
        await statement.bind([[], []]);
      });
    });
    it('...should not bind a 2D array if a row contains an unsupported parameter type.', async () => {
      const statement = await connection.createStatement();
      assert.notDeepEqual(statement, null);
      await statement.prepare(`INSERT INTO ${process.env.DB_SCHEMA}.${process.env.DB_TABLE} VALUES(?, ?, ?)`);
      await assert.rejects(async () => {
        await statement.bind([[1, { unsupported: true }, 10], [2, 'ok', 20]]);
      });
    });
    it('...should bind a 2D array with BigInt, floating-point, mixed int/float, boolean, and undefined values.', async () => {
      await assert.doesNotReject(async () => {
        const statement = await connection.createStatement();
        assert.notDeepEqual(statement, null);
        await statement.prepare(`INSERT INTO ${process.env.DB_SCHEMA}.${process.env.DB_TABLE} VALUES(?, ?, ?)`);
        await statement.bind([[BigInt(1), 'a', 10], [BigInt(2), undefined, 20.5]]);
        await statement.bind([[true, 'a', 1], [false, 'b', 2]]);
      });
    });
    it('...should bind a 2D array with Buffer and ArrayBuffer values.', async () => {
      await assert.doesNotReject(async () => {
        const statement = await connection.createStatement();
        assert.notDeepEqual(statement, null);
        await statement.prepare(`INSERT INTO ${process.env.DB_SCHEMA}.${process.env.DB_TABLE} VALUES(?, ?, ?)`);
        const arrayBuf = new Uint8Array([1, 2, 3, 4]).buffer;
        await statement.bind([
          [1, Buffer.from('ab'), 10],
          [2, arrayBuf, 20],
          [3, null, 30],
        ]);
      });
    });
    it('...should export ODBC parameter status constants.', () => {
      assert.strictEqual(typeof odbc.SQL_PARAM_SUCCESS, 'number');
      assert.strictEqual(typeof odbc.SQL_PARAM_SUCCESS_WITH_INFO, 'number');
      assert.strictEqual(typeof odbc.SQL_PARAM_ERROR, 'number');
      assert.strictEqual(typeof odbc.SQL_PARAM_UNUSED, 'number');
      assert.strictEqual(typeof odbc.SQL_PARAM_DIAG_UNAVAILABLE, 'number');
    });
  }); // '...with promises...'
});
