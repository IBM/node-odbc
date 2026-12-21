/* eslint-env node, mocha */
/* global BigInt */
const assert = require('assert');
const odbc   = require('../../lib/odbc');
const { Cursor } = require('../../lib/Cursor');

describe('.execute([calback])...', () => {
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

    const EXECUTE_TYPE_ERROR = {
      name: 'TypeError',
      message: '[node-odbc]: Incorrect function signature for call to statement.execute({object}[optional], {function}[optional]).',
    };
    const DUMMY_CALLBACK = () => {};
    const PREPARE_SQL = `INSERT INTO ${process.env.DB_SCHEMA}.${process.env.DB_TABLE} VALUES(?, ?, ?)`;

    assert.throws(() => {
      statement.execute(PREPARE_SQL);
    }, EXECUTE_TYPE_ERROR);
    assert.throws(() => {
      statement.execute(PREPARE_SQL, DUMMY_CALLBACK);
    }, EXECUTE_TYPE_ERROR);
    assert.throws(() => {
      statement.execute(1);
    }, EXECUTE_TYPE_ERROR);
    assert.throws(() => {
      statement.execute(1, DUMMY_CALLBACK);
    }, EXECUTE_TYPE_ERROR);
  });
  describe('...with callbacks...', () => {
    it('...should execute if a valid SQL string has been prepared and valid values bound.', (done) => {
      connection.createStatement((error1, statement) => {
        assert.deepEqual(error1, null);
        assert.notDeepEqual(statement, null);
        statement.prepare(`INSERT INTO ${process.env.DB_SCHEMA}.${process.env.DB_TABLE} VALUES(?, ?, ?)`, (error2) => {
          assert.deepEqual(error2, null);
          statement.bind([1, 'bound', 10], (error3) => {
            assert.deepEqual(error3, null);
            statement.execute((error4, result4) => {
              assert.deepEqual(error4, null);
              assert.notDeepEqual(result4, null);
              connection.query(`SELECT * FROM ${process.env.DB_SCHEMA}.${process.env.DB_TABLE}`, (error5, result5) => {
                assert.deepEqual(error5, null);
                assert.notDeepEqual(result5, null);
                assert.deepEqual(result5.length, 1);
                assert.deepEqual(result5[0].ID, 1);
                assert.deepEqual(result5[0].NAME, 'bound');
                assert.deepEqual(result5[0].AGE, 10);
                done();
              });
            });
          });
        });
      });
    });
    it('...should execute if bind has not been called and the prepared statement has no parameters.', (done) => {
      connection.createStatement((error1, statement) => {
        assert.deepEqual(error1, null);
        assert.notDeepEqual(statement, null);
        statement.prepare(`INSERT INTO ${process.env.DB_SCHEMA}.${process.env.DB_TABLE} VALUES(1, 'bound', 10)`, (error2) => {
          assert.deepEqual(error2, null);
          statement.execute((error4, result4) => {
            assert.deepEqual(error4, null);
            assert.notDeepEqual(result4, null);
            connection.query(`SELECT * FROM ${process.env.DB_SCHEMA}.${process.env.DB_TABLE}`, (error5, result5) => {
              assert.deepEqual(error5, null);
              assert.notDeepEqual(result5, null);
              assert.deepEqual(result5.length, 1);
              assert.deepEqual(result5[0].ID, 1);
              assert.deepEqual(result5[0].NAME, 'bound');
              assert.deepEqual(result5[0].AGE, 10);
              done();
            });
          });
        });
      });
    });
    it('...should not execute if prepare has not been called.', (done) => {
      connection.createStatement((error1, statement) => {
        assert.deepEqual(error1, null);
        assert.notDeepEqual(statement, null);
        statement.execute((error2, result2) => {
          assert.notDeepEqual(error2, null);
          assert.deepEqual(error2 instanceof Error, true);
          assert.deepEqual(result2, null);
          done();
        });
      });
    });
    it('...should not execute if bind has not been called and the prepared statement has parameters.', (done) => {
      connection.createStatement((error1, statement) => {
        assert.deepEqual(error1, null);
        assert.notDeepEqual(statement, null);
        statement.prepare(`INSERT INTO ${process.env.DB_SCHEMA}.${process.env.DB_TABLE} VALUES(?, ?, ?)`, (error2) => {
          assert.deepEqual(error2, null);
          statement.execute((error3, result3) => {
            assert.notDeepEqual(error3, null);
            assert.deepEqual(error3 instanceof Error, true);
            assert.deepEqual(result3, null);
            done();
          });
        });
      });
    });
    it('...should not execute if bind values are incompatible with the fields they are binding to.', (done) => {
      connection.createStatement((error1, statement) => {
        assert.deepEqual(error1, null);
        assert.notDeepEqual(statement, null);
        statement.prepare(`INSERT INTO ${process.env.DB_SCHEMA}.${process.env.DB_TABLE} VALUES(?, ?, ?)`, (error2) => {
          assert.deepEqual(error2, null);
          statement.bind(['ID', 10, 'AGE'], (error3) => {
            assert.deepEqual(error3, null);
            statement.execute((error4, result4) => {
              assert.notDeepEqual(error4, null);
              assert.deepEqual(error4 instanceof Error, true);
              assert.deepEqual(result4, null);
              done();
            });
          });
        });
      });
    });
    it('...should return a Cursor instead of a result set if {cursor: true} has been passed as an option.', (done) => {
      connection.query(`INSERT INTO ${process.env.DB_SCHEMA}.${process.env.DB_TABLE} VALUES(1, 'bound', 10)`, (error1) => {
        assert.deepEqual(error1, null);
        connection.createStatement((error2, statement) => {
          assert.deepEqual(error2, null);
          assert.notDeepEqual(statement, null);
          statement.prepare(`SELECT * FROM ${process.env.DB_SCHEMA}.${process.env.DB_TABLE}`, (error3) => {
            assert.deepEqual(error3, null);
            statement.execute({cursor: true}, (error4, cursor) => {
              assert.deepEqual(error4, null);
              assert.deepEqual(cursor instanceof Cursor, true);
              cursor.fetch((error5, result1) => {
                assert.deepEqual(error5, null);
                assert.notDeepEqual(result1, null);
                assert.deepEqual(result1.length, 1);
                assert.deepEqual(result1[0].ID, 1);
                assert.deepEqual(result1[0].NAME, 'bound');
                assert.deepEqual(result1[0].AGE, 10);
                cursor.fetch((error6, result2) => {
                  assert.deepEqual(error6, null);
                  assert.notDeepEqual(result2, null);
                  assert.deepEqual(result2.length, 0);
                  assert.deepEqual(cursor.noData, true);
                  cursor.close((error7) => {
                    assert.deepEqual(error7, null);
                    statement.close((error8) => {
                      assert.deepEqual(error8, null);
                      done();
                    });
                  });
                });
              });
            });
          });
        });
      });
    });
    it('...should return a Cursor instead of a result set if {fetchSize: <number>} has been passed as an option.', (done) => {
      connection.query(`INSERT INTO ${process.env.DB_SCHEMA}.${process.env.DB_TABLE} VALUES(1, 'bound', 10)`, (error1) => {
        assert.deepEqual(error1, null);
        connection.createStatement((error2, statement) => {
          assert.deepEqual(error2, null);
          assert.notDeepEqual(statement, null);
          statement.prepare(`SELECT * FROM ${process.env.DB_SCHEMA}.${process.env.DB_TABLE}`, (error3) => {
            assert.deepEqual(error3, null);
            statement.execute({fetchSize: 5}, (error4, cursor) => {
              assert.deepEqual(error4, null);
              assert.deepEqual(cursor instanceof Cursor, true);
              cursor.fetch((error5, result1) => {
                assert.deepEqual(error5, null);
                assert.notDeepEqual(result1, null);
                assert.deepEqual(result1.length, 1);
                assert.deepEqual(result1[0].ID, 1);
                assert.deepEqual(result1[0].NAME, 'bound');
                assert.deepEqual(result1[0].AGE, 10);
                cursor.fetch((error6, result2) => {
                  assert.deepEqual(error6, null);
                  assert.notDeepEqual(result2, null);
                  assert.deepEqual(result2.length, 0);
                  assert.deepEqual(cursor.noData, true);
                  cursor.close((error7) => {
                    assert.deepEqual(error7, null);
                    statement.close((error8) => {
                      assert.deepEqual(error8, null);
                      done();
                    });
                  });
                });
              });
            });
          });
        });
      });
    });
    it('...should leave a valid Statement after a Cursor generated from that Statement is closed.', (done) => {
      connection.query(`INSERT INTO ${process.env.DB_SCHEMA}.${process.env.DB_TABLE} VALUES(1, 'bound', 10)`, (error1, result1) => {
        assert.deepEqual(error1, null);
        connection.createStatement((error2, statement) => {
          assert.deepEqual(error2, null);
          assert.notDeepEqual(statement, null);
          statement.prepare(`SELECT * FROM ${process.env.DB_SCHEMA}.${process.env.DB_TABLE}`, (error3) => {
            assert.deepEqual(error3, null);
            statement.execute({cursor: true}, (error4, cursor) => {
              assert.deepEqual(error4, null);
              assert.deepEqual(cursor instanceof Cursor, true);
              cursor.fetch((error5, result1) => {
                assert.deepEqual(error5, null);
                assert.notDeepEqual(result1, null);
                assert.deepEqual(result1.length, 1);
                assert.deepEqual(result1[0].ID, 1);
                assert.deepEqual(result1[0].NAME, 'bound');
                assert.deepEqual(result1[0].AGE, 10);
                cursor.fetch((error6, result2) => {
                  assert.deepEqual(error6, null);
                  assert.notDeepEqual(result2, null);
                  assert.deepEqual(result2.length, 0);
                  assert.deepEqual(cursor.noData, true);
                  cursor.close((error7) => {
                    assert.deepEqual(error7, null);
                    // use the same prepared statement, but this time without a Cursor
                    statement.execute((error8, statementResult) => {
                      assert.deepEqual(error8, null);
                      assert.notDeepEqual(statementResult, null);
                      assert.deepEqual(statementResult.length, 1);
                      assert.deepEqual(statementResult[0].ID, 1);
                      assert.deepEqual(statementResult[0].NAME, 'bound');
                      assert.deepEqual(statementResult[0].AGE, 10);
                      statement.close((error9) => {
                        assert.deepEqual(error9, null);
                        done();
                      });
                    });
                  });
                });
              });
            });
          });
        });
      });
    });
    it('...should accept a timeout option without crashing', (done) => {
      connection.createStatement((error1, statement) => {
        assert.deepEqual(error1, null);
        assert.notDeepEqual(statement, null);
        statement.prepare(`SELECT * FROM ${process.env.DB_SCHEMA}.${process.env.DB_TABLE}`, (error2) => {
          assert.deepEqual(error2, null);
          statement.execute({timeout: 10}, (error3, result) => {
            assert.deepEqual(error3, null);
            assert.notDeepEqual(result, null);
            statement.close((error4) => {
              assert.deepEqual(error4, null);
              done();
            });
          });
        });
      });
    });
    it('...should execute a batch INSERT with a 2D parameter array.', (done) => {
      connection.createStatement((error1, statement) => {
        assert.deepEqual(error1, null);
        assert.notDeepEqual(statement, null);
        statement.prepare(`INSERT INTO ${process.env.DB_SCHEMA}.${process.env.DB_TABLE} VALUES(?, ?, ?)`, (error2) => {
          assert.deepEqual(error2, null);
          statement.bind([[1, 'alpha', 10], [2, 'beta-longer', 20], [3, 'c', 30]], (error3) => {
            assert.deepEqual(error3, null);
            statement.execute((error4, result4) => {
              assert.deepEqual(error4, null);
              assert.notDeepEqual(result4, null);
              assert.deepEqual(result4.count, 3);
              assert.deepEqual(result4.paramsProcessed, 3);
              assert.deepEqual(result4.paramStatus.length, 3);
              connection.query(`SELECT * FROM ${process.env.DB_SCHEMA}.${process.env.DB_TABLE} ORDER BY ID`, (error5, result5) => {
                assert.deepEqual(error5, null);
                assert.deepEqual(result5.length, 3);
                assert.deepEqual(result5[0], { ID: 1, NAME: 'alpha', AGE: 10 });
                assert.deepEqual(result5[1], { ID: 2, NAME: 'beta-longer', AGE: 20 });
                assert.deepEqual(result5[2], { ID: 3, NAME: 'c', AGE: 30 });
                statement.close((error6) => {
                  assert.deepEqual(error6, null);
                  done();
                });
              });
            });
          });
        });
      });
    });
  }); // '...with callbacks...'
  describe('...with promises...', () => {
    it('...should execute if a valid SQL string has been prepared and valid values bound.', async () => {
      const statement = await connection.createStatement();
      assert.notDeepEqual(statement, null);
      await statement.prepare(`INSERT INTO ${process.env.DB_SCHEMA}.${process.env.DB_TABLE} VALUES(?, ?, ?)`);
      await statement.bind([1, 'bound', 10]);
      const result1 = await statement.execute();
      assert.notDeepEqual(result1, null);
      assert.deepEqual(result1.count, 1);
      const result2 = await connection.query(`SELECT * FROM ${process.env.DB_SCHEMA}.${process.env.DB_TABLE}`);
      assert.notDeepEqual(result2, null);
      assert.deepEqual(result2.length, 1);
      assert.deepEqual(result2[0].ID, 1);
      assert.deepEqual(result2[0].NAME, 'bound');
      assert.deepEqual(result2[0].AGE, 10);
    });
    it('...should execute if bind has not been called and the prepared statement has no parameters.', async () => {
      const statement = await connection.createStatement();
      assert.notDeepEqual(statement, null);
      await statement.prepare(`INSERT INTO ${process.env.DB_SCHEMA}.${process.env.DB_TABLE} VALUES(1, 'bound', 10)`);
      const result1 = await statement.execute();
      assert.notDeepEqual(result1, null);
      assert.deepEqual(result1.count, 1);
      const result2 = await connection.query(`SELECT * FROM ${process.env.DB_SCHEMA}.${process.env.DB_TABLE}`);
      assert.notDeepEqual(result2, null);
      assert.deepEqual(result2.length, 1);
      assert.deepEqual(result2[0].ID, 1);
      assert.deepEqual(result2[0].NAME, 'bound');
      assert.deepEqual(result2[0].AGE, 10);
    });
    it('...should not execute if prepare has not been called.', async () => {
      const statement = await connection.createStatement();
      assert.notDeepEqual(statement, null);
      await assert.rejects(async () => {
        await statement.execute();
      });
    });
    it('...should not execute if bind has not been called and the prepared statement has parameters.', async () => {
      const statement = await connection.createStatement();
      assert.notDeepEqual(statement, null);
      await statement.prepare(`INSERT INTO ${process.env.DB_SCHEMA}.${process.env.DB_TABLE} VALUES(?, ?, ?)`);
      await assert.rejects(async () => {
        await statement.execute();
      });
    });
    it('...should not execute if bind values are incompatible with the fields they are binding to.', async () => {
      const statement = await connection.createStatement();
      assert.notDeepEqual(statement, null);
      await statement.prepare(`INSERT INTO ${process.env.DB_SCHEMA}.${process.env.DB_TABLE} VALUES(?, ?, ?)`);
      await statement.bind(['ID', 10, 'AGE']);
      await assert.rejects(async () => {
        await statement.execute();
      });
    });
    it('...should return a Cursor instead of a result set if {cursor: true} has been passed as an option.', async () => {
      await connection.query(`INSERT INTO ${process.env.DB_SCHEMA}.${process.env.DB_TABLE} VALUES(1, 'bound', 10)`);
      const statement = await connection.createStatement();
      assert.notDeepEqual(statement, null);
      await statement.prepare(`SELECT * FROM ${process.env.DB_SCHEMA}.${process.env.DB_TABLE}`);
      const cursor = await statement.execute({cursor: true});
      assert.deepEqual(cursor instanceof Cursor, true);
      let result = await cursor.fetch();
      assert.deepEqual(result.length, 1);
      assert.deepEqual(result[0].ID, 1);
      assert.deepEqual(result[0].NAME, 'bound');
      assert.deepEqual(result[0].AGE, 10);
      result = await cursor.fetch();
      assert.deepEqual(result.length, 0);
      assert.deepEqual(cursor.noData, true);
      await cursor.close();
      await statement.close();
    });
    it('...should return a Cursor instead of a result set if {fetchSize: <number>} has been passed as an option.', async () => {
      await connection.query(`INSERT INTO ${process.env.DB_SCHEMA}.${process.env.DB_TABLE} VALUES(1, 'bound', 10)`);
      const statement = await connection.createStatement();
      assert.notDeepEqual(statement, null);
      await statement.prepare(`SELECT * FROM ${process.env.DB_SCHEMA}.${process.env.DB_TABLE}`);
      const cursor = await statement.execute({fetchSize: 5});
      assert.deepEqual(cursor instanceof Cursor, true);
      let result = await cursor.fetch();
      assert.deepEqual(result.length, 1);
      assert.deepEqual(result[0].ID, 1);
      assert.deepEqual(result[0].NAME, 'bound');
      assert.deepEqual(result[0].AGE, 10);
      result = await cursor.fetch();
      assert.deepEqual(result.length, 0);
      assert.deepEqual(cursor.noData, true);
      await cursor.close();
      await statement.close();
    });
    it('...should leave a valid Statement after a Cursor generated from that Statement is closed.', async () => {
      await connection.query(`INSERT INTO ${process.env.DB_SCHEMA}.${process.env.DB_TABLE} VALUES(1, 'bound', 10)`);
      const statement = await connection.createStatement();
      assert.notDeepEqual(statement, null);
      await statement.prepare(`SELECT * FROM ${process.env.DB_SCHEMA}.${process.env.DB_TABLE}`);
      const cursor = await statement.execute({fetchSize: 5});
      assert.deepEqual(cursor instanceof Cursor, true);
      let cursorResult = await cursor.fetch();
      assert.deepEqual(cursorResult.length, 1);
      assert.deepEqual(cursorResult[0].ID, 1);
      assert.deepEqual(cursorResult[0].NAME, 'bound');
      assert.deepEqual(cursorResult[0].AGE, 10);
      cursorResult = await cursor.fetch();
      assert.deepEqual(cursorResult.length, 0);
      assert.deepEqual(cursor.noData, true);
      await cursor.close();
      // use the same prepared statement, but this time without a Cursor
      const statementResult = await statement.execute();
      assert.deepEqual(statementResult.length, 1);
      assert.deepEqual(statementResult[0].ID, 1);
      assert.deepEqual(statementResult[0].NAME, 'bound');
      assert.deepEqual(statementResult[0].AGE, 10);
      await statement.close();
    });
    it('...should accept a timeout option without crashing', async () => {
      const statement = await connection.createStatement();
      assert.notDeepEqual(statement, null);
      await statement.prepare(`SELECT * FROM ${process.env.DB_SCHEMA}.${process.env.DB_TABLE}`);
      const result = await statement.execute({timeout: 10});
      assert.notDeepEqual(result, null);
      await statement.close();
    });
    it('...should execute a batch INSERT with a 2D parameter array.', async () => {
      const statement = await connection.createStatement();
      await statement.prepare(`INSERT INTO ${process.env.DB_SCHEMA}.${process.env.DB_TABLE} VALUES(?, ?, ?)`);
      await statement.bind([
        [1, 'short', 10],
        [2, 'much-longer-name', 20],
        [3, '', 30],
      ]);
      const result = await statement.execute();
      assert.deepEqual(result.count, 3);
      assert.deepEqual(result.paramsProcessed, 3);
      assert.deepEqual(result.paramStatus.length, 3);
      result.paramStatus.forEach((status) => {
        assert.ok(status === odbc.SQL_PARAM_SUCCESS || status === odbc.SQL_PARAM_SUCCESS_WITH_INFO);
      });
      const rows = await connection.query(`SELECT * FROM ${process.env.DB_SCHEMA}.${process.env.DB_TABLE} ORDER BY ID`);
      assert.deepEqual(rows.length, 3);
      assert.deepEqual(rows[0], { ID: 1, NAME: 'short', AGE: 10 });
      assert.deepEqual(rows[1], { ID: 2, NAME: 'much-longer-name', AGE: 20 });
      assert.deepEqual(rows[2], { ID: 3, NAME: '', AGE: 30 });
      await statement.close();
    });
    it('...should execute a batch INSERT with null values and all-null columns.', async () => {
      const statement = await connection.createStatement();
      await statement.prepare(`INSERT INTO ${process.env.DB_SCHEMA}.${process.env.DB_TABLE} VALUES(?, ?, ?)`);
      await statement.bind([
        [1, null, null],
        [2, 'alice', null],
        [3, null, null],
      ]);
      const result = await statement.execute();
      assert.deepEqual(result.count, 3);
      const rows = await connection.query(`SELECT * FROM ${process.env.DB_SCHEMA}.${process.env.DB_TABLE} ORDER BY ID`);
      assert.deepEqual(rows.length, 3);
      assert.deepEqual(rows[0], { ID: 1, NAME: null, AGE: null });
      assert.deepEqual(rows[1], { ID: 2, NAME: 'alice', AGE: null });
      assert.deepEqual(rows[2], { ID: 3, NAME: null, AGE: null });
      await statement.close();
    });
    it('...should execute a batch UPDATE and batch DELETE with 2D parameter arrays.', async () => {
      const insertStmt = await connection.createStatement();
      await insertStmt.prepare(`INSERT INTO ${process.env.DB_SCHEMA}.${process.env.DB_TABLE} VALUES(?, ?, ?)`);
      await insertStmt.bind([
        [1, 'one', 10],
        [2, 'two', 20],
        [3, 'three', 30],
      ]);
      await insertStmt.execute();
      await insertStmt.close();

      const updateStmt = await connection.createStatement();
      await updateStmt.prepare(`UPDATE ${process.env.DB_SCHEMA}.${process.env.DB_TABLE} SET NAME = ?, AGE = ? WHERE ID = ?`);
      await updateStmt.bind([
        ['ONE', 100, 1],
        ['THREE', 300, 3],
      ]);
      const updateResult = await updateStmt.execute();
      assert.deepEqual(updateResult.count, 2);
      await updateStmt.close();

      const afterUpdate = await connection.query(`SELECT * FROM ${process.env.DB_SCHEMA}.${process.env.DB_TABLE} ORDER BY ID`);
      assert.deepEqual(afterUpdate[0], { ID: 1, NAME: 'ONE', AGE: 100 });
      assert.deepEqual(afterUpdate[1], { ID: 2, NAME: 'two', AGE: 20 });
      assert.deepEqual(afterUpdate[2], { ID: 3, NAME: 'THREE', AGE: 300 });

      const deleteStmt = await connection.createStatement();
      await deleteStmt.prepare(`DELETE FROM ${process.env.DB_SCHEMA}.${process.env.DB_TABLE} WHERE ID = ?`);
      await deleteStmt.bind([[1], [3]]);
      const deleteResult = await deleteStmt.execute();
      assert.deepEqual(deleteResult.count, 2);
      await deleteStmt.close();

      const afterDelete = await connection.query(`SELECT * FROM ${process.env.DB_SCHEMA}.${process.env.DB_TABLE} ORDER BY ID`);
      assert.deepEqual(afterDelete.length, 1);
      assert.deepEqual(afterDelete[0], { ID: 2, NAME: 'two', AGE: 20 });
    });
    it('...should allow re-binding a statement between 2D batch arrays and 1D single-row arrays.', async () => {
      const statement = await connection.createStatement();
      await statement.prepare(`INSERT INTO ${process.env.DB_SCHEMA}.${process.env.DB_TABLE} VALUES(?, ?, ?)`);

      await statement.bind([[1, 'batch1', 10], [2, 'batch2', 20]]);
      const batchResult1 = await statement.execute();
      assert.deepEqual(batchResult1.count, 2);
      assert.deepEqual(batchResult1.paramsProcessed, 2);

      await statement.bind([3, 'single', 30]);
      const singleResult = await statement.execute();
      assert.deepEqual(singleResult.count, 1);
      assert.strictEqual(singleResult.paramStatus, undefined);

      await statement.bind([[4, 'batch3', 40]]);
      const batchResult2 = await statement.execute();
      assert.deepEqual(batchResult2.count, 1);
      assert.deepEqual(batchResult2.paramsProcessed, 1);

      const rows = await connection.query(`SELECT * FROM ${process.env.DB_SCHEMA}.${process.env.DB_TABLE} ORDER BY ID`);
      assert.deepEqual(rows.length, 4);
      assert.deepEqual(rows[0].NAME, 'batch1');
      assert.deepEqual(rows[1].NAME, 'batch2');
      assert.deepEqual(rows[2].NAME, 'single');
      assert.deepEqual(rows[3].NAME, 'batch3');
      await statement.close();
    });
    it('...should allow re-binding a statement directly between 2D batch arrays of different sizes.', async () => {
      const statement = await connection.createStatement();
      await statement.prepare(`INSERT INTO ${process.env.DB_SCHEMA}.${process.env.DB_TABLE} VALUES(?, ?, ?)`);

      await statement.bind([
        [1, 'a', 10],
        [2, 'bb', 20],
        [3, 'ccc', 30],
      ]);
      const result1 = await statement.execute();
      assert.deepEqual(result1.count, 3);
      assert.deepEqual(result1.paramsProcessed, 3);
      assert.deepEqual(result1.paramStatus.length, 3);

      await statement.bind([
        [4, 'dddd', 40],
        [5, 'e', 50],
      ]);
      const result2 = await statement.execute();
      assert.deepEqual(result2.count, 2);
      assert.deepEqual(result2.paramsProcessed, 2);
      assert.deepEqual(result2.paramStatus.length, 2);

      await statement.bind([
        [6, 'f', 60],
        [7, 'g', 70],
        [8, 'h', 80],
        [9, 'i', 90],
      ]);
      const result3 = await statement.execute();
      assert.deepEqual(result3.count, 4);
      assert.deepEqual(result3.paramsProcessed, 4);
      assert.deepEqual(result3.paramStatus.length, 4);

      const rows = await connection.query(`SELECT * FROM ${process.env.DB_SCHEMA}.${process.env.DB_TABLE} ORDER BY ID`);
      assert.deepEqual(rows.length, 9);
      await statement.close();
    });
    it('...should execute a batch INSERT with BigInt, undefined, multi-byte UTF-8, and mixed scalar values.', async () => {
      const statement = await connection.createStatement();
      await statement.prepare(`INSERT INTO ${process.env.DB_SCHEMA}.${process.env.DB_TABLE} VALUES(?, ?, ?)`);
      const params = [
        [BigInt(1), 'café', 10],
        [BigInt(2), 42, undefined],
        [BigInt(3), undefined, 30],
      ];
      await statement.bind(params);
      const result = await statement.execute();
      assert.deepEqual(result.count, 3);
      assert.deepEqual(result.paramsProcessed, 3);
      assert.deepEqual(result.parameters, params);

      const rows = await connection.query(`SELECT * FROM ${process.env.DB_SCHEMA}.${process.env.DB_TABLE} ORDER BY ID`);
      assert.deepEqual(rows.length, 3);
      assert.deepEqual(rows[0], { ID: 1, NAME: 'café', AGE: 10 });
      assert.deepEqual(rows[1], { ID: 2, NAME: '42', AGE: null });
      assert.deepEqual(rows[2], { ID: 3, NAME: null, AGE: 30 });
      await statement.close();
    });
    it('...should handle SQL_NO_DATA when a batch UPDATE or DELETE matches 0 rows.', async () => {
      const updateStmt = await connection.createStatement();
      await updateStmt.prepare(`UPDATE ${process.env.DB_SCHEMA}.${process.env.DB_TABLE} SET NAME = ? WHERE ID = ?`);
      await updateStmt.bind([
        ['nobody', 999],
        ['still-nobody', 1000],
      ]);
      const updateResult = await updateStmt.execute();
      assert.deepEqual(updateResult.count, 0);
      assert.deepEqual(updateResult.paramStatus.length, 2);
      await updateStmt.close();

      const deleteStmt = await connection.createStatement();
      await deleteStmt.prepare(`DELETE FROM ${process.env.DB_SCHEMA}.${process.env.DB_TABLE} WHERE ID = ?`);
      await deleteStmt.bind([[999], [1000]]);
      const deleteResult = await deleteStmt.execute();
      assert.deepEqual(deleteResult.count, 0);
      assert.deepEqual(deleteResult.paramStatus.length, 2);
      await deleteStmt.close();
    });
  }); // '...with promises...'
});
