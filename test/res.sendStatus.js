'use strict'

var assert = require('node:assert')
var express = require('..')
var request = require('supertest')

describe('res', function () {
  describe('.sendStatus(statusCode)', function () {
    it('should send the status code and message as body', function (done) {
      var app = express();

      app.use(function(req, res){
        res.sendStatus(201);
      });

      request(app)
      .get('/')
      .expect(201, 'Created', done);
    })

    it('should work with unknown code', function (done) {
      var app = express();

      app.use(function(req, res){
        res.sendStatus(599);
      });

      request(app)
      .get('/')
      .expect(599, '599', done);
    })

    it('should roll back status and headers when sending fails', function(done){
      var app = express();
      var etagFn = app.get('etag fn');
      var fail = true;

      app.set('etag', function(body, encoding){
        if (fail) {
          fail = false;
          throw new Error('etag failed');
        }

        return etagFn(body, encoding);
      });

      app.use(function(req, res){
        res.status(201).set('X-Before', 'yes');

        try {
          res.sendStatus(202);
        } catch (err) {
          assert.strictEqual(res.statusCode, 201);
          assert.strictEqual(res.get('Content-Type'), undefined);
          assert.strictEqual(res.get('Content-Length'), undefined);
          assert.strictEqual(res.get('ETag'), undefined);
          assert.strictEqual(res.get('X-Before'), 'yes');
          res.status(500).send('fallback');
        }
      });

      request(app)
      .get('/')
      .expect('X-Before', 'yes')
      .expect('Content-Type', 'text/html; charset=utf-8')
      .expect(500, 'fallback', done);
    })

    it('should raise error for invalid status code', function (done) {
      var app = express()

      app.use(function (req, res) {
        res.sendStatus(undefined).end()
      })

      request(app)
        .get('/')
        .expect(500, /TypeError: Invalid status code/, done)
    })
  })
})
